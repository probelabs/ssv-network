# Learning Report: TARE Domain Fuzzer → SSV Specter

**Source:** `.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/domain_fuzzer/`  
**Related CI:** `scripts/ci-domain-fuzzer.sh`, `Makefile` targets, `foundry.toml` comments  
**Target consumers:** `/workspace/tools/ssv-specter`, `/workspace/test/pentest`  
**Date:** 2026-07-22

---

## 1. File inventory and architecture

### 1.1 Full tree (`test/domain_fuzzer/`)

| Path | Role |
|------|------|
| **Core engine** | |
| `TareDomainHandler.sol` | Role-aware **action grammar** (~45 `u_*` / `t_*` moves); per-action telemetry; Honest/Lazy IM; after every move → `ghost.checkHard` |
| `TareGhostState.sol` | Shadow books + **G0–G9 hard** + **G10–G12 phase/fairness** + **G13 soft** + economic soft metrics |
| `TareBiasedWalker.sol` | Non-uniform action weights for scripted/deep walks (not Foundry selector weights) |
| `TareDomainFuzzer.t.sol` | Entry suites: Honest/Lazy **invariants**, ScriptedWalk, BiasedWalk, Adversarial compositions, DeepCampaign |
| **Specialized forced suites** | |
| `TareDomainFuzzer_NavBatchGrief.t.sol` | Mid-batch NAV grief (structural hole H1) |
| `TareDomainFuzzer_ProdNav.t.sol` / `_ProdClock.t.sol` | Production NavCalculator / maxNavAge clock |
| `TareDomainFuzzer_SpicyLedgerNav.t.sol` / `_SpicyCash.t.sol` / `_SpiceHunt.t.sol` | Soft spice hazards (mark lag, cash egress) |
| `TareDomainFuzzer_BlackSwan.t.sol` | Forced extreme PoCs |
| `TareDomainFuzzer_BlindOracles.t.sol` | View/operator oracle traps |
| `TareDomainFuzzer_OperatorMatrix.t.sol` | 7540 operator matrix R1–R8 |
| `TareDomainFuzzer_ShareholderLifecycle.t.sol` | Share-token lifecycle |
| `TareDomainFuzzer_TwinPolicy.t.sol` | Differential Honest vs Lazy on same seed |
| `TareDomainFuzzer_MultiLP_SoftGate.t.sol` | Multi-LP fairness soft-gate (harness-only) |
| **Forced MED hunts** | |
| `hunt/MED_Hunt_*.t.sol` (13 files) | Narrow forced Medium hunts (exchange, dust, pause, vault NAV, peer patterns, …) |
| **Threat model** | |
| `threat_model/ThreatCatalog.sol` | Hazard IDs + spice ranks |
| `threat_model/HazardTemplates.sol` | Multi-step preferred sketches (tags, not free calldata) |
| `threat_model/SpicyOracles.sol` | Soft oracle helpers |
| `threat_model/ThreatHarnessBase.t.sol` / `ThreatModel_Campaign.t.sol` | Catalog-driven campaign |
| **Minimizer / CX library** | |
| `tools/WalkRecorder.sol` | Ring buffer of last 64 steps; dump on ghost fail |
| `tools/WalkRecorder.t.sol` | Unit + integration for recorder |
| `counterexamples/CX_*.t.sol` | Minimized, fast, non-fuzz regression PoCs |
| `counterexamples/README.md` | CX index + classification (SHIP Medium vs OOS residual) |
| **Honesty about holes** | |
| `anti_fuzzer/README.md` | Index of ≤5 structural holes the walker **cannot** reach by design |

### 1.2 Architecture (data flow)

```
┌──────────────────────────────────────────────────────────────────┐
│ Suites (TareDomainFuzzer*.t.sol, hunt/*, threat_model/*)         │
│  · Foundry invariant targets (Honest / Lazy)                     │
│  · Scripted / Biased walks · Adversarial compositions · Deep     │
└────────────────────────────┬─────────────────────────────────────┘
                             │ targetSelector(u_*, t_*)  OR  manual call sequence
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│ TareDomainHandler                                                │
│  · Domain-legal moves (not random ABI)                           │
│  · Actors: LPs, donor, junkOwner, IM/PM/servicer/…               │
│  · Bounds + try/catch (precondition fail = telemetry, not noise) │
│  · ImMode: Honest always updateNav-before-approve; Lazy ~50% skip│
│  · WalkRecorder ring; dumpWalk on ghostCheckFailures             │
│  · After each action: _check → ghost.checkHard(tag)              │
└────────────────────────────┬─────────────────────────────────────┘
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│ TareGhostState                                                   │
│  Hard G0–G8 always; G9 one-shot post-finalize; G10 suite-level   │
│  G11 cancel refund; G12 approve quote; G13 soft mark-drift       │
│  Soft: donations, freezes, dilution bps, stuck-pending, view skew│
└──────────────────────────────────────────────────────────────────┘
```

**Secret sauce (one sentence):**  
domain-legal multi-module moves + after-every-move hard conservation + dual trust-policy modes + structured adversarial skeletons + soft metrics that never promote OOS dilution to High.

### 1.3 Invariants (hard vs soft)

| ID | Kind | Statement (abbrev) |
|----|------|--------------------|
| **G0** | Hard | Per tracked loan: sum of known ledger accounts == 0 |
| **G1** | Hard | Vault USDC ≥ pendingDeposit + claimableRedeem; `idleLiquidity` residual match |
| **G2** | Hard | Loans USDC ≥ Σ ACC_CASH (tracked) |
| **G3** | Hard | ACC_CASH ≥ 0 per tracked loan |
| **G4–G5** | Hard | Aggregate 7540 counters == Σ registered controllers |
| **G6** | Hard | Vault share balance ≥ claimable deposit shares + pending redeem shares |
| **G7–G8** | Hard | Claimable assets ↔ shares paired emptiness |
| **G9** | Hard (armed) | Post-finalize: `lastNav == bal + loanNav − pending − claimableRedeem` |
| **G10** | Hard (suite) | `navStart == 0` (phase idle) — **not** inside `checkHard` so mid-batch suites stay valid |
| **G11** | Hard (path) | Cancel refund == pre-cancel pending |
| **G12** | Hard (path) | Approve mint == pre-approve quote |
| **G13** | Soft | \|lastNav − fairNav\| bps under true loan mark |
| Dilution / freezes / mid-list cash | Soft | Never fail alone; residual / Medium-class stress telemetry |

Suite-level invariant functions on Honest/Lazy:

```201:220:tare-io__tare-contracts/test/domain_fuzzer/TareDomainFuzzer.t.sol
  function invariant_HardConservation_G0_G8() public {
    ghost.checkHard("invariant");
  }
  function invariant_NoSwallowedGhostFailures() public view {
    assertEq(handler.ghostCheckFailures(), 0);
  }
  function invariant_TelemetryMonotone() public view {
    assertLe(handler.actionsSucceeded(), handler.actionsAttempted());
  }
  function invariant_G9FailuresZero() public view {
    assertEq(ghost.g9Failures(), 0);
  }
  function invariant_PhaseIdle_G10() public view {
    ghost.checkPhaseIdle("invariant");
  }
```

### 1.4 CI / Makefile / foundry.toml

**Script tiers** (`scripts/ci-domain-fuzzer.sh`):

| Tier | Contents | Invariants? |
|------|----------|-------------|
| **fast** (PR default) | `hunt/*` → `threat_model/*` → `TareDomainFuzzer_*.t.sol` → core seeds/Adv (exclude slow) | No |
| **extended** | fast + ScriptedWalk 32/64 | No |
| **nightly** | extended + ScriptedWalk 96/128/256 + Deep | No |
| **full** | entire `test/domain_fuzzer/*` | **Yes** (manual/local only) |

**Makefile:** `domain-fuzzer-ci`, `domain-fuzzer-ci-extended`, `domain-fuzzer-nightly`, `domain-fuzzer-full`.

**foundry.toml:** deliberately does **not** pin high `[invariant]` runs in default profile — local override only:

```text
FOUNDRY_INVARIANT_RUNS=128 FOUNDRY_INVARIANT_DEPTH=48 make domain-fuzzer-full
```

**Why:** long invariant campaigns must not poison ordinary `forge test` / PR latency. Permanent regression is the **forced PoC + short Adv + telemetry** tier; discovery fuzz is opt-in.

---

## 2. How domain modeling works

### 2.1 Actions = domain-legal moves, not free calldata

Handler exposes **~45** selectors with stable IDs `A_REQ_DEP=0 … A_IW_BATCH=44`, split:

- **`u_*` untrusted:** 7540 request/cancel/claim (asset + mint/share twins), donate vault/loans, inbound junk NFT, borrower pay, exchange create/cancel/accept (single + multi-loan + vault sale), setOperator, operator request/claim, lock-to-unlocker drain path.
- **`t_*` trusted:** updateNav, partial/round-robin approve, waterfall/seed cash/collect, investor withdraw (single + batch), fee egress (servicer/originator), returnFunds/refundBorrower, warps (short + past maxNavAge), spam loan mint, PM sale/accept, fundLoan, transferLoans, nav loan toggle.

Invariant targeting is an explicit selector list (lockstep with `A_COUNT`):

```141:193:tare-io__tare-contracts/test/domain_fuzzer/TareDomainFuzzer.t.sol
  function _targetAllSelectors(TareDomainHandler h) internal {
    bytes4[] memory sels = new bytes4[](45);
    // ... u_* and t_* selectors ...
    targetContract(address(h));
    targetSelector(FuzzSelector({addr: address(h), selectors: sels}));
  }
```

### 2.2 Bounds and precondition handling

- Amounts bound into **economic ranges** (e.g. deposits 1e6–15_000e6; approve ≤ pending).
- Handler **mints USDC / sets approvals / pranks roles** so a “legal” move is actually attemptable.
- `try/catch` on product calls: precondition failures increment **attempted** and leave **succeeded** false — **not** invariant failures.
- Hard fail only when `checkHard` throws → `ghostCheckFailures++` then re-raise (never swallow).

```384:392:tare-io__tare-contracts/test/domain_fuzzer/TareDomainHandler.sol
  function _check(string memory tag) internal {
    _recordWalkStep(tag);
    try ghost.checkHard(tag) {
      _sampleAlice();
    } catch {
      ghostCheckFailures++;
      walk.dumpWalk(string.concat("ghost-fail:", tag));
      ghost.checkHard(tag); // re-raise
    }
  }
```

### 2.3 Actors and seeded micro-economy

Every suite builds the same multi-module world (`_buildHandler`):

| Actor | Role |
|-------|------|
| alice / bob / carol | Shareholder LPs + 7540 controllers (ghost-registered) |
| donor | Untrusted USDC donor |
| junkOwner | Spam/junk loan NFT for inbound grief (MED-01 grammar) |
| manager (IM), PM, servicer, borrower, originator, guardian, investor | Trusted grammar |
| operatorLp, unlocker | Operator / SECURITY#1-class unlocker paths |

Seed always: vault idle USDC, vault-owned loan + external loans + junk loan, mock NAV finalize, mutual Investor registration for exchange, **`ghost.checkHard("seed")` before any fuzz**.

### 2.4 Tokens and modules in scope

- **USDC (MockUSDC):** vault reserves, donations, loan cash, exchange settlement.
- **VaultShareToken:** share custody G6/G7/G8; shareholder roles granted to LPs.
- **PortfolioVault + Loans + LoansNFT + LoansExchange + MockNavCalculator** (default) — production NavCalculator only in specialized ProdNav/Spicy suites.
- Ghost tracks **registered** controllers/loans only (explicit anti-false-green boundary).

### 2.5 Dual policy modes (trust surface as a first-class dimension)

```solidity
enum ImMode { Honest, Lazy }
// Honest: always try updateNav before approveDeposit / approveRedemption
// Lazy:   salt % 2 == 0 → skip updateNav (~50%) — donation lag / ops sloppiness
```

Lazy re-enters known **OOS-trust** residuals without turning them into High: conservation must still hold; dilution is soft-only.

### 2.6 Biased sampling of the action space

Uniform `op % 45` under-samples multi-step Lazy/MED/exchange hazards. `TareBiasedWalker` reweights (TOTAL_WEIGHT = 230): critical actions (requestDeposit, donate, inbound NFT, updateNav, approveDeposit) get weight **12**; often-noop cancels/warps get **1**. Scripted/deep walks use `pickOp` + `stepBiased`; Foundry invariant still uniform over selectors unless extended later.

### 2.7 Hazard templates and adversarial compositions

- **HazardTemplates:** multi-step preferred sketches as human tags (`step:inbound_nft_to_vault`, …) aligned with catalog spice ranks — documentation + biased-walk bias, not free ABI.
- **Adversarial suite:** fixed MED-01 freeze→recover, donation+Lazy, cashflow chain, exchange lifecycle, long warp stale-NAV, spam loans — each asserts G* green and logs soft metrics.

---

## 3. Avoiding false greens and measuring action-space coverage

### 3.1 False-green killers (hard)

1. **After-every-move G0–G8** — conservation is not only end-of-test.
2. **G9 one-shot arming** — only immediately post-successful finalize; disarmed after check so mid-lifecycle pending cannot false-fail NAV identity.
3. **G10 phase idle as separate oracle** — catches “books solvent but approvals brick mid-batch” without polluting mid-batch grief suites.
4. **`invariant_NoSwallowedGhostFailures`** — harness integrity: checkHard throw must surface.
5. **G11/G12 on success paths** — cancel refund and approve mint-vs-quote, not just aggregate balances.
6. **Registered-set discipline** — sums only over ghost-registered controllers/loans (documented hole H2 if you forget to register).

### 3.2 Soft metrics that *prove stress happened* (coverage, not pass criteria)

Without these, a green run can mean “grammar never hit the hazard,” not “hazard is safe.”

| Signal | Coverage claim |
|--------|----------------|
| `actionsAttempted` / `actionsSucceeded` / per-action tables | Grammar live; not stuck on one no-op |
| `successRateBps` moderate (not 100%) | Expected no-ops (cancel empty, accept no offer) |
| `approveWithoutNavCount` under Lazy | Lazy path exercised |
| `inboundNftGriefCount`, `holdingsFreezeHits`, `freezeObservations` | MED-01 preconditions hit |
| `spamLoansCreated` | Repeat grief inventory |
| `g9Checks > 0` with `g9Failures == 0` | Finalize identity actually sampled |
| `maxDilutionBps`, `dilutionSamples` | Lazy donation stress quantified (OOS residual) |
| `peakMarkDriftBps` (G13) | Prod mark lag sampled |
| Biased walk `criticalHits ≥ steps/3` | Weight table actually bias-hits hazard ops |

**Campaign rule:** soft dilution / freeze counts never alone justify High; High needs G0–G9 hard fail + concrete untrusted-root sequence.

### 3.3 Structural anti-fuzzer honesty (≤5 holes)

`anti_fuzzer/README.md` documents **what the walker cannot claim**:

| Hole | Unreachable by design | Forced elsewhere |
|------|----------------------|------------------|
| H1 | Mid multi-batch NAV | NavBatchGrief |
| H2 | Unregistered controllers/loans | harness note |
| H3 | Concurrent multi-offer book | unit tests |
| H4 | Prod DPD true-mark compositions | ProdNav / SpicyLedgerNav |
| H5 | TrustedCalls/Safe/pause/CLE | BlackSwan / OpsSmoke / residuals |

**False green prevention at the meta level:** green domain fuzzer ≠ “all protocol surfaces safe” — only the **declared grammar**.

### 3.4 Twin policy (differential)

`TareDomainFuzzer_TwinPolicy.t.sol`: same seed under Honest vs Lazy; assert conservation both; on donation path **Lazy dilution bps ≥ Honest** (Lazy must not accidentally look “fairer” than Honest). Prevents silent regression of the dual-mode economic story.

### 3.5 Minimizer path: walk dump → CX

`WalkRecorder` keeps last 64 tags + seeds; on ghost fail dumps chronological replay sketch → hand-minimize into `counterexamples/CX_*.t.sol` → permanent fast CI without re-running long fuzz.

### 3.6 CI tiering as coverage strategy

- **fast** locks ship MEDs + Adv + specialized forced suites.
- **nightly** adds long walks + Deep metrics dumps.
- **full** only for local invariant discovery.  
This separates “we still protect known findings” from “we spent 40 minutes hoping for a new High.”

---

## 4. What is unique vs generic Foundry invariant fuzzing

| Generic Foundry invariant | TARE domain fuzzer |
|---------------------------|--------------------|
| Random calls to open selectors on target contracts | **Domain grammar** that funds actors, bounds amounts, pranks roles |
| Reverts often dominate runtime; few multi-module states | try/catch **expected** reverts; multi-module state (7540 books + loan cash + NFT nonce + NAV age) composed intentionally |
| Single `invariant_*` end checks | **After every action** hard ghost + optional armed G9 |
| One actor / one trust assumption | **Honest vs Lazy IM** as first-class modes + twin differential |
| No severity split | Hard High-class vs soft OOS/Medium telemetry |
| Fail = stop | Soft metrics still dump dilution/freeze for residual classification |
| No knowledge of known bugs | Adversarial skeletons encode MED-01/02 / donation / stale NAV |
| Silent under-sampling | Biased weights + HazardTemplates + critical-hit assertions |
| Fuzz is the PoC | Walk dump → **minimized CX library** for ship/regression |
| Implicit “green = safe” | Explicit **anti_fuzzer holes** + specialized forced suites |
| Heavy invariant in every CI | Tiered CI: forced PoCs permanent; invariants manual |

Raw freeform ABI fuzz is almost pure noise on TARE: nearly every cash-moving entrypoint is role-gated and precondition-heavy. The domain fuzzer is a **composition layer** over identities already defined in GlobalConservation — asking whether those identities survive adversarial *legal* sequences.

---

## 5. Five concrete techniques to port to SSV Specter / pentest

Map each technique to existing SSV surfaces so implementation is actionable.

### Technique 1 — After-every-step hard ghosts + soft stress telemetry (split severity)

**TARE pattern:** `checkHard` after every handler action; soft fields never fail alone.

**Port to SSV:**

- In `test/pentest/framework/invariants.ts` (and runner), after **each** handler step in campaigns 01–08, always run:
  - **Hard:** `checkEthConservation`, `checkCssvSupply` (when staking live), dual fee-index monotonicity, packed precision for fee params, cluster balance ≥ 0, operator earnings non-negative.
  - **Soft:** peak mark drift for EB lag vs true EB, Lazy-oracle skip counts, liquidatable-but-not-liquidated duration, dual-denom residual gap bps.
- Mirror TARE rule in reports: soft residual ≠ High; hard fail + sticky grammar path = finding candidate.
- Extend `tools/ssv-specter/shadow-ledger/formulas.ts` as the G0-style ledger recompute (vUnits ceil, dual packing) and **diff after every step** (already the design intent — enforce in `shadow-diff.ts` runner path).

**Practical snippet shape (TS):**

```ts
// after each domain action
const hard = [checkEthConservation(snap), checkCssvSupply(cssv), checkEthFeePackPrecision(fee)];
for (const r of hard) if (!r.ok) throw new Error(`HARD ${r.name}: ${r.detail}`);
// soft: record only
metrics.peakMarkDriftBps = max(metrics.peakMarkDriftBps, sampleEbDriftBps(...));
```

### Technique 2 — Dual policy modes + twin differential (Honest vs Lazy ops)

**TARE pattern:** Honest always refresh NAV before approve; Lazy skips ~50%; TwinPolicy asserts Lazy ≥ Honest dilution.

**Port to SSV:**

- Define **OracleMode / FeeMode** on the world:
  - **HonestOracle:** `commitRoot` / `updateClusterBalance` always before fee-sensitive ops (withdraw, liquidate, migrate).
  - **LazyOracle:** randomly skip EB commit (stale EB) before withdraw/liquidate/fee declaration — models ops lag without inventing a High if conservation holds.
- Twin campaign: same sticky seed under both modes; assert hard conservation both; soft residual (undercharge bps under Lazy) monotone vs Honest.
- Wire into `test/pentest/campaigns/04-oracle-eb` and `07-contaminated`; store metrics in campaign JSON like TARE Deep dumps.

### Technique 3 — Biased / sticky grammar over uniform random + action telemetry

**TARE pattern:** `TareBiasedWalker` + HazardTemplates + per-action attempt/success; assert critical mass.

**Port to SSV:**

- Specter already has `sticky-grammar/paths.ts` CANONICAL paths — treat these as **A_*** critical weight tier (EMPTY→MIGRATE, EB_HIGH→EMPTY→REG).
- Add weight table for general walk (when not sticky-only): e.g. high weight on `MIGRATE`, `EMPTY`, `EB_HIGH`, `LIQ`, `FEE_EXEC`; low on pure no-ops.
- Per-action counters in `runner.ts` / `report.ts`:
  - `attemptedByAction`, `succeededByAction`
  - Assert `g9`-analog: `commitRoot` or migrate success sampled (`> 0`) in deep runs
  - Assert sticky criticalHits ≥ threshold on biased walks
- Fail CI if a “green” deep run has `succeeded(MIGRATE)==0` or `succeeded(EMPTY)==0` — that is a **coverage false green**, not safety.

### Technique 4 — Explicit anti-fuzzer holes + specialized forced suites

**TARE pattern:** ≤5 documented holes; forced suites for what the walker skips; CI fast tier runs forced, not only random.

**Port to SSV:**

Document a small hole index (new `tools/ssv-specter/reports/anti-fuzzer-holes.md` or pentest README section):

| Hole | Why walker misses it | Forced suite |
|------|----------------------|--------------|
| H1 Mid multi-oracle partial root | Single-shot commit in handler | Contaminated / coalition mid-vote |
| H2 Untracked clusters | Ghost registration only | Multi-cluster conservation campaign |
| H3 Dual-denom mid-migration book | Single migrate step bias | SEC-SSV-05 sticky path always-on |
| H4 UUPS / initializer / module swap | Deliberate non-goal of economic grammar | unit upgrade tests |
| H5 Whitelist / operator whitelist bitmap | Auth surface | auth hunt campaigns |

Make `npm run test:pentest` CI **fast** = sticky canaries + KI regression + conservation seeds; long composition matrix = nightly; pure random Echidna remains separate.

### Technique 5 — Walk recorder → minimized CX library (ship vs residual)

**TARE pattern:** ring buffer dump on hard fail → `counterexamples/CX_*.t.sol` + classification README; mutation guards anti-PoC.

**Port to SSV:**

- In `test/pentest/framework/runner.ts`, keep last N step tags + seeds; on hard invariant fail dump replay sketch to `test/pentest/reports/` or `test/integration/audit/`.
- Maintain a **CX index** next to Immunefi PoCs:
  - Ship KIs: SEC-SSV-01/03/05 (already gists under `docs/audit/immunefi/`)
  - Residuals: soft Lazy-oracle undercharge, dual-denom lag — classified OOS/ops, not High
- Add **mutation-guard** tests: flip one precondition (no EMPTY before MIGRATE, no EB_HIGH, wrong oracle set) and assert impact dies — TARE’s `CX_MED_MutationGuards` pattern.
- Specter `twin-world` + sticky path IDs become the **replay sketch language** (terminals already named REG/REM/MIGRATE/…).

---

## 6. Suggested SSV adoption checklist (short)

| # | Action | Where |
|---|--------|--------|
| 1 | Enforce post-step hard ghost list; soft metrics never fail alone | `test/pentest/framework/invariants.ts`, `runner.ts` |
| 2 | Add HonestOracle / LazyOracle modes + twin campaign | `world.ts`, campaign 04/07 |
| 3 | Per-action telemetry + critical-hit floor on sticky/biased walks | `report.ts`, sticky interpreter |
| 4 | Write anti-fuzzer holes (≤5) and map to forced suites | `tools/ssv-specter/reports/` or `test/pentest/README.md` |
| 5 | Walk dump on fail + CX/mutation library for KIs | `test/pentest` + `docs/audit/immunefi` |
| 6 | Tier CI: fast forced + KI; nightly long matrix; no default multi-hour invariant | package scripts / justfile (mirror `ci-domain-fuzzer.sh`) |

---

## 7. Key code anchors (for re-read)

| Concern | Path |
|---------|------|
| Handler grammar + ImMode + `_check` | `tare-io__tare-contracts/test/domain_fuzzer/TareDomainHandler.sol` |
| G0–G13 definitions | `.../TareGhostState.sol` |
| Selector targeting + suites | `.../TareDomainFuzzer.t.sol` |
| Biased weights | `.../TareBiasedWalker.sol` |
| Twin Honest/Lazy | `.../TareDomainFuzzer_TwinPolicy.t.sol` |
| Walk minimizer | `.../tools/WalkRecorder.sol` |
| Structural holes | `.../anti_fuzzer/README.md` |
| CI tiers | `tare-io__tare-contracts/scripts/ci-domain-fuzzer.sh` |
| Metrics operator manual | `.learn/.../audit/findings/DOMAIN-FUZZER-METRICS.md` |
| Parent narrative | `.learn/.../audit/findings/DOMAIN-FUZZER.md` |

---

## 8. Bottom line for Specter

TARE’s domain fuzzer is not “more runs of Foundry invariant.” It is:

1. a **protocol-aware move language**,  
2. **conservation oracles that fire every step**,  
3. **honest dual trust policies** with soft residual measurement,  
4. **biased + forced compositions** so green means something, and  
5. a **pipeline from random walk → minimized CX → permanent CI**.

SSV Specter already encodes sticky paths, shadow ledger, precision lattice, oracle coalitions, and twin world offline. The highest-leverage port is to **bind those offline instruments to the same discipline**: every live step → hard shadow-diff; dual Lazy/Honest oracle modes; coverage telemetry so a green pentest board cannot be an empty grammar; explicit holes; CX minimizers for ship KIs.
