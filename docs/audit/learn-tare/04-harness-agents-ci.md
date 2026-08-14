# 04 — Harness, Agents, CI (TARE → SSV)

**Source corpus:** `/workspace/.learn/2026-07-tare-sherlock-audit/`  
**Primary package:** `tare-io__tare-contracts/`  
**SSV counterparts:** `/workspace/test/{helpers,setup,pentest}/`, `/workspace/.github/workflows/`  
**Date extracted:** 2026-07-22

This note captures how the TARE Sherlock campaign built multi-role worlds, ghost books, agent hunt process, and tiered fuzzer/PoC CI — then maps five concrete techniques onto SSV’s `world.ts` / contaminated fixtures / pen-test harness.

---

## 1. Fixture / world construction (multi-role actors)

### 1.1 TARE layered bases

| Layer | File | What it seeds |
|-------|------|----------------|
| Loan roles | `test/setup/LoansTestBase.t.sol` | `borrower`, `servicer`, `investor`, `originator`, `guardian`, `admin`, `randomUser`, `recoveryAddress`; USDC mint/approve; warps `timeNow` |
| Vault roles | `test/VaultTestBase.t.sol` | Extends loans base; deploys exchange + mock NAV calc + share token + vault; grants PM/IM/admin; shareholders |
| Domain fuzzer world | `TareDomainFuzzer.t.sol` → `_buildHandler` | Adds LP cast (`alice`/`bob`/`carol`), `donor`, `junkOwner`, vault + external + spam loans; registers ghost controllers/loans; seeds NAV |
| Handler actors | `TareDomainHandler.sol` | Trusted: `manager` (IM), `pm`, `servicer`, `originator`, `guardian`, `investor`; Untrusted: `lps[]`, `donor`, `nftJunkOwner`, `operatorLp`, `unlocker` |

**Pattern:** inherit a role-rich base, then **specialize** the world for the campaign (domain fuzzer, operator matrix, prod NAV) without re-deploying core plumbing each time.

Role construction conventions:

- Stable names via `makeAddr("roleName")` — deterministic, readable dumps.
- Role registration is **explicit** (`loans.registerAddress(Roles.Investor, …)`, `shareToken.grantRole(SHAREHOLDER_ROLE, …)`).
- Trusted vs untrusted actions are **prefixed** in the handler grammar: `u_*` vs `t_*` (45 action IDs, append-only).

### 1.2 SSV world layer (already present)

| Piece | Path | Role |
|-------|------|------|
| Harness fixtures | `test/setup/fixtures.ts` | Module harnesses + `mockOperator` loops |
| Presets | `test/helpers/fixture-presets.ts` | Thin wrappers (`defaultClustersFixture`, …) |
| Pen-test world | `test/pentest/framework/world.ts` | `mapActors` → `PenTestActors`; `create*World` per surface |
| Context | `test/helpers/context.ts` | `setupTestContext()` → connection + networkHelpers + signers |
| Contaminated | `test/pentest/framework/contaminated.ts` | Residual-risk seeds for campaign 07 |

SSV actor map (from `mapActors`):

```
protocol_owner / operator_owner → signers[0]  (harness mock operators own signers[0])
cluster_owner                   → signers[1]  (distinct for ACL cells)
liquidator                      → signers[2]
stranger                        → signers[3]
staker                          → signers[4]
oracle                          → signers[5]
reentrant_receiver              → signers[6]
```

**TARE lesson for SSV:** keep owner/operator co-located when fixtures require it, but **force distinct cluster/LP/oracle signers** so access-control matrix cells are meaningful (same rationale as TARE’s alice≠manager≠junkOwner).

### 1.3 Contaminated / residual-risk worlds

TARE did not only fuzz “clean deploy.” Specialized suites start mid-lifecycle:

- High-EB then empty (MED-01 / sticky residual class)
- Lazy IM (50% skip `updateNav` before approve)
- Multi-LP soft-gate, shareholder lifecycle, prod clock / prod NAV calculator
- Twin policy / operator matrix rows

SSV already mirrors this in `contaminated.ts`:

| Kind | Intent |
|------|--------|
| `sticky_empty_eth` | Register → high EB → remove all; measure residual vUnits |
| `sticky_empty_ssv` | Mock SSV register + `mockSetClusterVUnits` → empty-remove |
| `dual_denom` | Parallel SSV + ETH cluster residual |
| `shared_operator_multi` | Two owners, same operator set |

Campaign `07-contaminated.campaign.test.ts` binds residual worlds to high-value angles (`CL-MIGRATE-PHANTOM`, `CL-EB-RESET`, `CL-LIQUIDATE-SOLVENT`) instead of only clean seeds.

---

## 2. Ghost accounting / balance tracking

### 2.1 TARE: `TareGhostState` as shadow books

**File:** `test/domain_fuzzer/TareGhostState.sol`

Hard invariants (assert-fail after every domain action via `checkHard(tag)`):

| ID | Meaning |
|----|---------|
| **G0** | Per-loan sum of known ledger accounts == 0 (double-entry) |
| **G1** | Vault USDC ≥ pendingDeposit + claimableRedeem; `idleLiquidity` matches |
| **G2** | Loans USDC ≥ Σ ACC_CASH over **registered** loans |
| **G3** | ACC_CASH ≥ 0 per tracked loan |
| **G4/G5** | Aggregate pending/claimable counters == sum of registered controllers |
| **G6** | Vault share custody ≥ claimableDepositShares + pendingRedeemShares |
| **G7/G8** | Claimable assets ↔ shares paired emptiness per controller |
| **G9** | Opt-in post-finalize: `lastNav == bal + loanNav − pending − claimableRedeem` |

Phase / fairness oracles (not always inside `checkHard`):

| ID | Meaning |
|----|---------|
| **G10** | `navStart == 0` when path must be settleable (idle phase) — **not** mid multi-batch grief |
| **G11** | Cancel refunds exact pending |
| **G12** | Approve mint == pre-approve quote |
| **G13** | Soft mark-drift bps vs true loan NAV (prod calculator) |

Soft telemetry (never alone fails campaign): donations, freeze observations, dilution bps, stuck-pending duration, mid-list cash capture, view skew, peak balances.

**Registration discipline:** ghost only tracks `registerController` / `registerLoan`. Anti-fuzzer hole **H2**: unregistered entities can break reality while G4/G5 stay green — document the hole; don’t pretend full-system coverage.

### 2.2 Handler → ghost coupling

`TareDomainHandler`:

1. Executes a **domain-legal** move (`u_*` / `t_*`).
2. On success paths, notes soft events (`noteDonation`, `noteFreeze`, G11/G12 checks).
3. Always runs hard conservation (`ghost.checkHard` or equivalent failure counter).
4. On `ghostCheckFailures++`, dumps walk ring buffer (`WalkRecorder`).

**ImMode:**

- **Honest** — always try `updateNav` before approve.
- **Lazy** — ~50% skip updateNav (ops sloppiness / donation-lag stress).

This dual-mode is the campaign’s main “honest vs residual” switch — not random calldata.

### 2.3 SSV ghost analogs (partial)

| SSV helper | Path | What it checks |
|------------|------|----------------|
| ETH conservation | `test/helpers/invariants.ts` `checkETHConservation` | contract bal ≥ clusters + operators + network |
| Pen-test conservation | `test/pentest/framework/invariants.ts` | structured `InvariantResult` (no chai); soft `>=` for orphan dust |
| cSSV supply | same | supply == staked principal |
| Pack precision | same | ETH/SSV fee divisible by deducted digits |
| Validator count | helpers `checkValidatorCountConsistency` | DAO count == Σ active cluster validators |
| Balance deltas | `test/helpers/balance.ts` | pre/post ETH+SSV snapshots, gas-aware |

**Gap vs TARE:** SSV pen-test invariants are **post-step optional**, not auto-wired after every handler cell. TARE’s power was **every action → checkHard(tag)** with a failure counter + walk dump.

### 2.4 Walk recorder / minimizer

| Artifact | Role |
|----------|------|
| `WalkRecorder.sol` | Ring buffer of last N (tag, actionId, seed0, seed1) |
| `scripts/minimize_walk.md` | Dump → binary-search → `CX_*` counterexample |
| `test/domain_fuzzer/counterexamples/` | Minimized forced PoCs (`CX_MED01_*`, …) |

Policy: long invariant campaigns find walks; **CI keeps forced CX + Adv**, not full invariant wall clock.

---

## 3. Agent skills / audit playbooks (hunt methodology)

**Note:** There is **no** `.agents/skills` tree in this workspace or under the TARE learn pin. Methodology is encoded as **findings process docs** + **role frames**, not skill YAML.

### 3.1 Isolated role-memory process (anti-groupthink)

**Authority:** `audit/findings/ISOLATED-ROLE-MEMORY-PROCESS.md`

| Concept | Rule |
|---------|------|
| **Hard accept** | New untrusted root ∧ not KI ∧ distinct MED roots ∧ Medium-grade e2e — else DISCARD |
| **Refuse-before-polish** | Assign closed `refuse_code` before any submission prose |
| **Frame isolation** | Fresh subagent contexts **must not** load MED writeups / kill notes / judge prebuttal |
| **Integrator** | Second context **may** load kill notes; maps candidates → refuse codes |
| **Cap** | 2–4 frames per residual day |

Recommended frames: **F-LP**, **F-BORROW**, **F-BUYER**, **F-EXCH**, **F-AUTH**, **F-TIME**, **F-PROD**, **F-BLIND**.

SSV analog roles: **cluster owner**, **operator owner**, **staker**, **oracle**, **liquidator**, **stranger**, **DAO owner**, **upgrade/migration**.

### 3.2 Threat-model tooling layer

**Authority:** `audit/findings/THREAT-MODEL-TOOLING.md`  
**Code:** `test/domain_fuzzer/threat_model/`

```
ThreatModel_Campaign
  └─ ThreatHarnessBase (world + hit registry + sequence scorer)
       ├─ ThreatCatalog (hazard id, actor class, impact, spice 0–100, residual link)
       ├─ HazardTemplates (preferred multi-step tags)
       └─ SpicyOracles (theft oracle, dilution, drift — hard-fail only true untrusted theft)
```

**Spice ≠ Sherlock severity.** High spice = hunt priority. Hard-fail only on G* break or untrusted net theft. Soft: freeze, Lazy dilution, approval-class operator drains.

### 3.3 Operator / trust matrices

**Authority:** `audit/findings/OPERATOR-MATRIX.md`  
Force every ERC-7540 operator path; classify **SemiTrusted / SelfHarm** vs novel High. Row R7: stranger without grant always reverts.

SSV map: operator fee declare/execute, whitelist, liquidator, oracle quorum, cSSV transfer hooks — matrix rows must **prove impact and class**, not only “reverts when unauthorized.”

### 3.4 Anti-fuzzer structural holes

**Authority:** `test/domain_fuzzer/anti_fuzzer/README.md` + `ANTI-FUZZER-STRUCTURAL-HOLES.md`

Cap ≤5 holes the main walker cannot reach (mid-batch NAV, unregistered entities, concurrent multi-offer, prod true-mark, TrustedCalls/pause lattice). Force with specialized suites; do not infinite-expand grammar.

### 3.5 Residual / proof workflow

- `proof/vectors/*.yaml` — attack vectors with actor tags  
- `proof/residuals/*` — refuse-coded parks (`EXHAUSTED_NULL`, `OOS_TRUST`, …)  
- `audit/findings/*` — campaign memos, severity ledger, ship freeze  

Integrators match subagent claims against residual index **before** refiling.

---

## 4. CI workflows (fuzzer / PoC jobs)

### 4.1 TARE domain-fuzzer tiers

| Target | Script tier | Includes | Excludes |
|--------|-------------|----------|----------|
| `make domain-fuzzer-ci` | `fast` | hunt/* · threat_model/* · `TareDomainFuzzer_*.t.sol` · core seeds/Adv | `invariant_*`, `test_Deep_*`, `test_ScriptedWalk_*` |
| `make domain-fuzzer-ci-extended` | `extended` | fast + ScriptedWalk 32/64 | long walks, invariants |
| `make domain-fuzzer-nightly` | `nightly` | extended + 96/128/256 walks + Deep dumps | still **no** `invariant_*` |
| `make domain-fuzzer-full` | `full` | entire `test/domain_fuzzer/*` | manual/local only |

**Script:** `tare-io__tare-contracts/scripts/ci-domain-fuzzer.sh`  
**Doc:** `audit/findings/DOMAIN-FUZZER-CI.md`  
**Policy one-liner:** *PR CI = threat regression without invariant wall clock. Full invariant fuzz is nightly/manual only.*

Sequential phases improve log triage (phase banner per forge invocation).

Documented GH workflow (findings doc): `.github/workflows/domain-fuzzer-ci.yml` path-filtered; `workflow_dispatch` may select fast|extended|nightly — **never full**. (Not present inside the vendored pin package; policy still authoritative for porting.)

### 4.2 SSV repo CI (live)

| Workflow | Path | What runs |
|----------|------|-----------|
| Unit tests | `.github/workflows/tests.yaml` | `hardhat compile` + `hardhat test` + gas compare |
| Echidna | `.github/workflows/echidna.yaml` | Matrix over `test/echidna/*Echidna.sol`; property mode; corpus artifact |
| Forked tests | `.github/workflows/tests-forked.yaml` | Mainnet/hoodi fork suite |
| Slither | `.github/workflows/slither.yaml` | Static analysis |
| Coverage | `.github/workflows/code-coverage.yaml` | Coverage report |
| Lint / publish | `linter.yaml`, `publish.yaml` | Style / package |

**Gap:** SSV has strong **Echidna matrix CI** and Hardhat unit CI, but **no tiered pen-test / contaminated / campaign-07 permanent PR job** analogous to TARE’s `domain-fuzzer-ci` fast phase. Pen-test lives under `test/pentest/` and is run ad hoc unless wired.

### 4.3 Recommended SSV CI shape (from TARE)

```
fast (PR):
  1. hardhat test --grep "Pentest campaign 0[1-4]"   # surface campaigns
  2. hardhat test --grep "07-contaminated"           # residual worlds
  3. hardhat test test/integration/audit/*           # SEC-SSV PoC canaries
  4. echidna matrix (existing)

nightly:
  composition matrix 05, coupling bus 08, sticky-grammar
  longer echidna / forge invariant if added

full (manual):
  FOUNDRY/Hardhat invariant depth knobs only local
```

---

## 5. Five techniques for SSV `world.ts` / contaminated fixtures

Port these **as patterns**, not TARE domain names.

### Technique 1 — Role-cast world factory with explicit actor graph

**TARE:** `_buildHandler` mints alice/bob/carol + donor + junk + operator/unlocker; registers each with ghost and product roles.  
**SSV apply:**

- Extend `PenTestActors` / `mapActors` when campaigns need **multi-cluster owners**, **second staker**, **multiple oracles** (not just one `oracle` signer).
- Keep a factory like `createClustersWorld` but add `createMultiLpClustersWorld({ owners: 3 })` that:
  - maps `cluster_owners[i] = signers[1+i]`
  - seeds one validator per owner on shared or disjoint operator sets
  - returns `actors.extra` for composition matrix cells
- Never reuse `protocol_owner` as the grief victim when testing ACL.

### Technique 2 — Ghost books auto-run after every handler step

**TARE:** every `u_*`/`t_*` ends with `checkHard(tag)`; soft metrics always sampled.  
**SSV apply:**

- In `test/pentest/framework/execute.ts` (or handler wrappers), after each successful cell:
  1. Snapshot ETH liabilities (`checkEthConservation`)
  2. If staking world: `checkCssvSupply`
  3. If EB path: operator vUnits consistency (`assertOperatorVUnits`)
  4. Pack-precision on any fee mutation
- Return `InvariantResult[]` into the runner; escalate `ok:false` to finding JSON (TARE’s ghostCheckFailures++).
- Tag checks with `angleId + mutation + actor` for dump readability.

### Technique 3 — Contaminated residual seeds as first-class worlds

**TARE:** specialized suites start mid-lifecycle (inbound NFT freeze, mid-list cash, Lazy IM).  
**SSV already has builders; deepen them:**

| Builder | Strengthen |
|---------|------------|
| `createStickyEmptyEthWorld` | Assert post-empty `getClusterVUnits` / explicit EB flag; feed into migrate + re-register angles |
| `preferSsvSticky` | Keep as dual-denom sticky probe for SEC-SSV-05 class |
| `createDualDenomWorld` | Always document `residualApplied` / `skipReason` (honest skip ≠ silent pass) |
| `createSharedOperatorMultiClusterWorld` | Cross-owner liquidation / fee index coupling |

Campaign rule: **high-value angles must run on ≥1 contaminated world**, not only clean `seedCluster: true`.

### Technique 4 — Dual policy modes (Honest / Lazy) for semi-trusted actors

**TARE:** `ImMode.Honest` vs `ImMode.Lazy` (~50% skip NAV refresh).  
**SSV apply:**

- **Oracle modes:** Honest oracle always commits increasing block + fair EB; Lazy oracle delays commits / skips updates while fees accrue on stale vUnits.
- **Operator fee modes:** Honest declare→wait→execute within period; Lazy leaves declared fee hanging across upgrade timestamp / migration (`UPGRADE_TIMESTAMP` class).
- **Liquidator modes:** Honest liquidates only when undercollateralized; Lazy / grief liquidator probes solvent clusters (`CL-LIQUIDATE-SOLVENT`).
- Encode mode on the world: `world.policy = { oracle: "lazy", im: "honest" }` and have handlers branch — same grammar, different stress.

### Technique 5 — Walk ring + forced CX library + CI tier split

**TARE:** WalkRecorder on fail → minimize → `CX_*` under counterexamples/; PR CI runs CX/hunt/Adv only.  
**SSV apply:**

1. In pen-test runner, keep last N `(angleId, actor, mutation, handler, worldKind, seed)` on failure.
2. Promote stable bugs to `test/integration/audit/sec-ssv-*.test.ts` (already started for 01/03/05).
3. Add npm/just targets:
   - `just pentest-ci` → campaigns 01–04 + 07 + integration/audit
   - `just pentest-nightly` → 05 composition + 06 KI + 08 coupling
4. Never gate PR on full combinatorial sampleSize×depth; mirror TARE’s “no invariant wall clock in PR.”

---

## 6. Cross-map: TARE artifact → SSV home

| TARE | SSV home today | Port priority |
|------|----------------|---------------|
| `LoansTestBase` / `VaultTestBase` | `fixtures.ts` + `world.ts` | Done (maintain) |
| `TareGhostState` G0–G13 | `helpers/invariants.ts` + `pentest/framework/invariants.ts` | Wire auto post-step |
| `TareDomainHandler` u_*/t_* | `pentest/framework/handlers/*` | Add policy modes |
| Contaminated specialized suites | `contaminated.ts` + campaign 07 | Expand kinds; CI gate |
| `WalkRecorder` / `minimize_walk.md` | runner report JSON under `pentest/reports/` | Add ring + CX promote |
| `threat_model/*` spice catalog | `pentest/framework/catalog.ts` | Spice rank + refuse codes |
| Isolated role frames | docs/audit agent-*.md + process | Adopt refuse-before-polish |
| `domain-fuzzer-ci` tiers | missing | Add `pentest-ci` / echidna already exists |
| Anti-fuzzer hole cap | partial (framework honesty tests) | Document ≤5 unreachable holes |

---

## 7. STYLEGUIDE / CLAUDE / Makefile notes (TARE pin)

| File | Takeaway for harness authors |
|------|------------------------------|
| `STYLEGUIDE.md` | 2-space indent; events/structs/errors in interfaces; NatSpec on all functions; named imports |
| `CLAUDE.md` | `forge test` / match-contract patterns; **do not** `forge fmt`; defensive security only |
| `Makefile` | Explicit domain-fuzzer tiers; full suite never on PR |
| Product `CLAUDE.md` (SSV root) | Diamond storage only; dual cluster SSV/ETH; packed precision; reentrancy list |

When adding SSV pen-test helpers, prefer **append-only** action IDs / actor enums (TARE’s `A_COUNT = 45` discipline) so telemetry and CI match-tests stay stable.

---

## 8. Quick checklist (implementers)

- [ ] Worlds expose **named multi-role actors**, not “all signers[0]”
- [ ] Residual/contaminated builders set `residualApplied` + notes
- [ ] Every pen-test cell runs conservation-ish invariants
- [ ] Soft metrics separate from hard fail (Lazy dilution ≠ High)
- [ ] Forced PoCs in integration/audit; long fuzz nightly/manual
- [ ] Agent frames: refuse_code before writeup; no MED-memoir reload
- [ ] Document walker holes (≤5) instead of infinite grammar expand

---

## Source index (absolute paths)

```
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/setup/LoansTestBase.t.sol
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/VaultTestBase.t.sol
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/domain_fuzzer/TareGhostState.sol
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/domain_fuzzer/TareDomainHandler.sol
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/domain_fuzzer/TareDomainFuzzer.t.sol
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/domain_fuzzer/tools/WalkRecorder.sol
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/domain_fuzzer/threat_model/
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/test/domain_fuzzer/anti_fuzzer/README.md
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/scripts/ci-domain-fuzzer.sh
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/Makefile
/workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/STYLEGUIDE.md
/workspace/.learn/2026-07-tare-sherlock-audit/scripts/minimize_walk.md
/workspace/.learn/2026-07-tare-sherlock-audit/audit/findings/DOMAIN-FUZZER-CI.md
/workspace/.learn/2026-07-tare-sherlock-audit/audit/findings/THREAT-MODEL-TOOLING.md
/workspace/.learn/2026-07-tare-sherlock-audit/audit/findings/ISOLATED-ROLE-MEMORY-PROCESS.md
/workspace/.learn/2026-07-tare-sherlock-audit/audit/findings/OPERATOR-MATRIX.md
/workspace/test/pentest/framework/world.ts
/workspace/test/pentest/framework/contaminated.ts
/workspace/test/pentest/framework/invariants.ts
/workspace/test/helpers/{invariants,balance,context,fixture-presets}.ts
/workspace/test/setup/fixtures.ts
/workspace/.github/workflows/{tests,echidna,tests-forked,slither,code-coverage}.yaml
```
