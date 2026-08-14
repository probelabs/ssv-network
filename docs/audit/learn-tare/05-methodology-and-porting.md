# Tare Sherlock engagement — methodology & porting to SSV Specter

**Source corpus:** `/workspace/.learn/2026-07-tare-sherlock-audit/`  
**Primary entrypoints:** root `README.md` (contest Q&A + scope), `README-AUDIT.md` (workspace), `audit/STATUS.md`, `audit/scratch/top10-evidence/`  
**Target stack:** `/workspace/tools/ssv-specter` + `/workspace/test/pentest`  
**Date synthesized:** 2026-07-22  

This note extracts how the Tare contest was run as a **reusable hunt/test framework**, not a product-bug walkthrough. Product findings (MED-01/02, 0 novel High) are mentioned only where they illustrate process discipline.

---

## 1. Engagement methodology & tooling philosophy

### 1.1 Contest shell vs audit workspace

| Layer | Artifact | Job |
|-------|----------|-----|
| **Contest rules** | root `README.md` | Trust model, scope pin, chain/asset, known-issue pointers, severity interest list |
| **Workspace rules** | `docs/PROGRAM-RULES.md`, `README-AUDIT.md` | Digest: what *not* to file; where status lives |
| **Live status** | `audit/STATUS.md` | Waves, metrics, exit freeze, artifact map |
| **Stop condition** | `CAMPAIGN-EXIT-MEMO.md`, `SHIP-FREEZE.md` | Authoritative “do not invent Highs” |

Philosophy: **separate product truth (contracts + SECURITY.md) from contest narrative (exhaustion boards, judge packs)**. Discovery tools must not bake in “we already killed that” priors; defense packages may.

### 1.2 Proof-driven inventory (vectors → disposition)

The engagement was structured as a **proof project** (`proof.yaml`, project `tare-sherlock`, `overlay_audit`):

- **Specs ladder:** stakeholder → system → software → integration requirements (YAML under `specs/`).
- **Vectors:** ~70 dispositioned attack/coverage vectors under `proof/vectors/` (status never left as unresearched).
- **Residuals:** closed with explicit refuse codes (`EXHAUSTED_NULL`, `OOS_TRUST`, `KI_BAN`, `APPROVAL_CLASS`, …) in `proof/residuals/`.
- **Known issues:** first-class ban list (`SECURITY.md` #1–31, proof `known-issues/`).

Disposition mix that made “null” *evidence* rather than failure:

- closed-null · closed-ki · closed-oos · residual (tiny open set)
- **Novel clean High = 0** treated as honest result, not a quota miss

### 1.3 Multi-wave hunt with dual-track severity

Waves (Loans/Vault/Exchange → ledger deep → top-5 candidates → full-power → post-campaign tooling) all report through the same gates:

1. **Untrusted root preferred** (Investor-via-NFT is primary unprivileged surface).
2. **Trusted-role malice is invalid** unless cross-loan / third-party harm.
3. **Do not refile SECURITY.md** without a new root.
4. **Do not invent Highs** to hit goals (AC2 ≥10 Highs was **BLOCKED** honestly).

Post-freeze process package (ADHD 48h):

- **Track A** — ship set only (MED-01 + MED-02).
- **Track B** — residuals with refuse codes; **refuse-before-polish**.
- **Judge pack** — single watson entry, e2e-only re-run (no forge fuzz theater at freeze).

### 1.4 Tooling philosophy (one sentence)

> **Prefer small, project-specific models that speak domain-legal moves and hard economic oracles over large generic fuzzers that mostly auth-revert.**

Unpack:

| Principle | Tare realization |
|-----------|------------------|
| Domain over calldata | `TareDomainHandler` grammar (`u_*` / `t_*`), not freeform ABI fuzz |
| Ghost conservation after every move | `TareGhostState` G0–G9 hard; soft metrics never alone = High |
| Dual honesty modes | Honest IM vs Lazy IM (trust-gated dilution stays soft) |
| Spice ≠ severity | Threat catalog spice 0–100 for *hunting priority*; Sherlock H/M for *product* |
| Extension = new oracles / compositions | Not more random walks of the same grammar (`SUITE-EXTENSION-ROADMAP.md`) |
| Cap structural holes | Anti-fuzzer ≤5 holes; no infinite ABI backlog |
| Evidence bind | Logs, pins, gists, prod snapshot hashes — not prose alone |
| Freeze discipline | Ship set locked; MED e2e-only; null certificates |

### 1.5 Spec-vs-code red team

`SPEC-VS-CODE-FALSE-SAFETY.md` + `SPEC-RED-TEAM.md` systematically inventory **promises that look like safety** but are ops-only, inert, or dual-use (safety + grief). That is methodology: false safety is tracked as residual/ops/Low, not promoted to High without untrusted fund path.

---

## 2. What is in `top10-evidence` and how it relates to testing

Path: `.learn/2026-07-tare-sherlock-audit/audit/scratch/top10-evidence/`

This is a **frozen evidence bundle** for the “top validated residual package” and ship decision — not a list of 10 novel Highs. Companion prose: `audit/findings/TOP10-VALIDATED-ISSUE-CARDS.md` (honest severity; novel High = 0).

| Artifact | Role in the test story |
|----------|------------------------|
| `SUBMIT-SET-DECISION.md` | Authoritative ship/skip: **MED-01 + MED-02 only**; third Medium skipped; no invent Highs |
| `issue-quality-pass.log` | Quality re-capture of GH issues: Medium-not-High, not KI refile, gist runbooks |
| `medium-e2e-regression.log` | Foundry e2e for shipped Mediums (regression gate at freeze) |
| `ledger-vault-invariants.log` | Property suite (zero-sum ledger, cash ≥ 0, aggregates) — conservation backbone |
| `halmos-bounded.log` / `halmos-forge-twins.log` | Bounded symbolic / pure-math twin checks where tractable |
| `mcdc-req-closeout.log` | Req-side MC/DC / frettish closeout via `proof` tooling |
| `mcdc-code-blocked.md` | **Honest stop**: code MC/DC engine assumes `src/`; Foundry uses `contracts/` — document-and-stop, don’t fake coverage |
| `production-live-snapshot.md` | Avalanche live config/state bind (maxNavAge, allowances, TrustedCalls selectors) as severity/ops oracle |
| `avalanche-snapshot.log` | Command log for prod bind |
| `README.txt` | Bundle marker (empty listing stamp) |

**Relation to testing:** top10-evidence is the **judge-facing receipt** that multi-layer tests (e2e Mediums, invariants, optional Halmos, proof req MC/DC, live pin) actually ran and that **ship discipline** was applied. The parallel “top 10 cards” document ranks **residuals with PoC PASS** (operator redirect, dead unlocker, known KIs, design windows) without laundering them into novel Highs.

Testing pyramid as practiced:

```
Judge freeze
  └── MED e2e only (ship set)
Domain fuzzer + threat model (grammar · G* · spice · extension suites)
  └── audit_poc / CX_* counterexamples / mutation guards
GlobalConservation + PropertyInvariants + optional Halmos
proof vectors / residuals / req frettish
  └── prod snapshot bind
```

---

## 3. Named frameworks and how they compose

### 3.1 Domain fuzzer (core)

**Location:** `tare-io__tare-contracts/test/domain_fuzzer/`  
**Docs:** `DOMAIN-FUZZER.md`, `DOMAIN-FUZZER-METRICS.md`, `DOMAIN-FUZZER-BIAS.md`, `DOMAIN-FUZZER-MINIMIZER.md`, `DOMAIN-FUZZER-TWIN-POLICY.md`, `DOMAIN-FUZZER-CI.md`, …

```
Suites (Honest / Lazy invariants · ScriptedWalk · Adversarial · Deep)
        │ target selectors
        ▼
TareDomainHandler  — domain-legal u_*/t_* moves; ImMode; telemetry
        │ after each action: checkHard
        ▼
TareGhostState     — G0–G8 always · G9 post-finalize · G10 phase idle · G13 soft mark-drift
```

**Walks:**

| Walker | Role |
|--------|------|
| **ScriptedWalk** | Fixed modular op schedule; deterministic campaign |
| **Deep / MultiSeed** | Long Lazy walks; optional **biased** selection (`TareBiasedWalker`) |
| **Invariant targeting** | Foundry invariant over ~24 selectors (uniform among targets) |
| **Biased walk** | Reweights Lazy-relevant joints; does not zero any action |

**Minimizer:** `WalkRecorder` + `scripts/minimize_walk.md` → dump seed/op list → binary-search → `CX_*` counterexample tests under `counterexamples/`.

### 3.2 Threat-model / spice layer

**Location:** `test/domain_fuzzer/threat_model/`  
**Doc:** `THREAT-MODEL-TOOLING.md`

Sits **on top of** domain fuzzer:

| Piece | Function |
|-------|----------|
| `ThreatCatalog` | ~24 hazards: id, actor, impact, spice, residual link |
| `HazardTemplates` | Preferred multi-step sketches for top spice |
| `SpicyOracles` | Hard: conservation + **untrusted net theft**; soft: dilution, drift, freeze |
| `ThreatModel_Campaign` | Scripted MED-01/02 / donation-OOS / operator / green walks |

**Hard-fail only on:** G0–G9 break or unexplained untrusted net theft. Soft hazards log + score (green / low / medium / high-spice / critical-hunt).

### 3.3 Extension suites (composition, not more noise)

From status + roadmap — each adds **oracle class** or **multi-module composition**:

| Suite | Blind spot class |
|-------|------------------|
| **NavBatchGrief** | Phase bugs (mid-batch `navStart`, inbound restart) — G* alone blind |
| **BlindOracles** | View/approve formula twins; operator cancel→foreign receiver |
| **BlackSwan** | Extreme / trusted-stack stress (bounded) |
| **OperatorMatrix** | Approval-class matrix rows (catalog, not refile High) |
| **ShareholderLifecycle** | Role revoke × pending claims |
| **SpicyLedgerNav / ProdNav** | Prod calculator mark lag (G13 soft); not mock-NAV only |
| **TwinPolicy** | Same seed sequence Honest vs Lazy; dilution delta CI gate |
| **ProdClock** | Production-shaped `maxNavAge` clock |
| **MultiLP SoftGate** | Harness soft-gate fairness (HARNESS_ONLY) |
| **SpicyCash / SpiceHunt** | Cash egress / unlocker spice |

### 3.4 Anti-fuzzer (structural holes)

**Doc:** `ANTI-FUZZER-STRUCTURAL-HOLES.md` · cap **≤5 holes**

Documents what the **main walker cannot enter by design** (mid-batch phase, unregistered ghost universe, singleton offer book, mock vs prod mark, trusted stack). Prevents false confidence that “full green grammar” = full protocol.

**H2 false-green lesson:** conservation over *registered* sets can pass while untracked on-chain pending exists — that is **tooling** false green, not a product win.

### 3.5 Hunt / NULL / counterexample library

- `test/domain_fuzzer/hunt/MED_Hunt_*.t.sol` — surface-targeted Medium hunts ending in NULL cards under `candidates/`.
- `counterexamples/CX_*` — minimized regressions (MED-01/02, NavBatch, SLN lag, mutation guards).
- **Mutation guards** (`CX_MED_MutationGuards`) — anti-PoC: ship paths stay red if guards regress.

### 3.6 Process frameworks (human/agent orchestration)

| Name | Purpose |
|------|---------|
| **Kill-blind residual pass (I1)** | Cold surface force without loading MED kill notes; hard accept or discard in one session |
| **Isolated role memory (R5)** | Separate role frames (F-LP, F-BORROW, …) without shared kill-note groupthink; integrator merges |
| **Dual-track severity ledger** | Track A ship vs Track B refuse-coded residual |
| **Third-Medium null certificate** | Sealed “no third Medium” with reopen gate |
| **Submit-set decision** | Explicit park/skip to avoid diluting ship set |
| **Evidence bindings** | Pin hash, gist, forge re-verify |
| **ADHD backlog delivery** | Bounded non-trap process work (no long forge discovery waves after freeze) |

### 3.7 Composition diagram (whole engagement)

```
PROGRAM-RULES + SECURITY ban list
        │
        ▼
proof vectors (disposition) ──► residuals (refuse codes)
        │
        ├── manual HUNT-*.md waves
        ├── creative High waves (still 0 novel High)
        ├── peer-project ports
        │
        ▼
Domain fuzzer grammar + Ghost G0–G10
        │
        ├── Threat spice catalog / oracles
        ├── Extension suites (phase, prod NAV, twin, operator, …)
        ├── Anti-fuzzer hole account (≤5)
        └── Minimizer → CX_* + mutation guards
                │
                ▼
audit_poc e2e (ship) + top10-evidence + judge-pack freeze
```

---

## 4. Lessons for SSV Specter (`tools/ssv-specter`)

Cross-read with existing ADHD validation: `docs/audit/ADHD-specter-framework-validation.md`.

### 4.1 Avoid plan-theater

**Tare pattern:** catalogs and hazard IDs exist to *drive sequences and hard oracles*, not to print matrices. Extension roadmap explicitly rejects “more random walks of the same grammar.”

**Specter risk (already diagnosed):** plan matrix (angles × cells) and campaign metadata can pass while handlers skip, `runPlan` never runs, or composition pairs are labels only.

**Port the Tare fix:**

| Tare practice | Specter analogue |
|---------------|------------------|
| Domain handler success telemetry + ghostCheckFailures must be 0 | `execute` must run cells; skip budget hard-fail under `SPECTER_STRICT` |
| Green walk spice = 0 is telemetry, not “secure” | Offline self-test ≠ chain detector |
| Extension suites = new oracles | Sticky live, shadow-diff, real `commitRoot` — not more YAML angles |
| Anti-fuzzer capped holes | Cap missing handlers / unproven angles; publish skip allowlist with expiry |
| Freeze: e2e-only for ship | Canary + KI live repro must red when broken |

### 4.2 Avoid false greens

Concrete Tare false-green classes mapped to Specter:

| False green class | Tare example | Specter application |
|-------------------|--------------|---------------------|
| **Registered-universe ghost** | G* only over registered controllers | Shadow ledger only on tracked clusters → miss cross-cluster contamination |
| **Mock oracle identity** | MockNavCalculator hides mark lag | Mock EB root / mock `commitRoot` hides quorum bugs |
| **Soft metric as hard security** | Dilution bps / G13 never fail alone | Soft conservation `balance ≥ liabilities` allows underburn |
| **Honest ops mode only** | Lazy IM required to see residual | Only honest oracle/operator paths → miss sticky EB / coalition edges |
| **Phase idle always** | G10 excludes mid-batch | Always finalize EB update → miss mid-path sticky states |
| **Code MC/DC theater** | Engine blocked; documented stop | Don’t claim coverage from unexecuted plan cells |
| **Skip-as-green CI** | n/a (forge fails on assert) | `missingHandler → skip` rollup must not pass |

**Hard-fail oracle discipline (port):**

- **Hard:** dual-denom conservation identities, packing rejection, quorum mono-block, sticky residual EB after empty+migrate (chain-bound).
- **Soft:** spice scores, “interesting path,” catalog completeness alone.
- **Canary:** inject wrong shadow formula / ClusterLib fault → suite **must** go red (Tare mutation guards analogue).

### 4.3 Do not invent findings / quota theater

Tare’s strongest cultural export:

- Goal AC2 (≥10 Highs) **BLOCKED** with multi-wave null evidence.
- Top-10 cards are **validated residuals with honest severity**, not 10 Highs.
- Ship set **anti-dilution**: park MED-03/04 and third-Medium candidates rather than pad.

Specter/pen-test stack must not “prove” SEC-SSV refiles as novel or treat offline path counts as severity.

### 4.4 Domain-legal grammar > generic fuzz

Tare: random calldata is noise on role-gated RWA stack.  
SSV: generic Echidna without sticky grammar, packing lattice, dual-denom asymmetry, and weighted oracle coalitions converges on shallow bugs.

Specter’s instruments already match Tare’s “secret sauce” shape:

| Specter instrument | Tare cousin |
|--------------------|-------------|
| Sticky Grammar | Adversarial compositions + MED hunt scripts |
| Shadow Ledger | `TareGhostState` / GlobalConservation |
| Precision Lattice | Bounded amount ranges + packing-aware actions |
| Oracle Coalition | Role-aware trusted/untrusted grammar |
| Asymmetry Matrix | Dual-book / dual-IM twin policy |
| Twin World | TwinPolicy Honest vs Lazy |

**Composition order (Tare):** seed world → grammar steps → hard ghost → spice score → minimize CX.  
**Specter should:** plan → sticky/lattice paths → **live execute** → shadow-diff each fee step → canary red-team → report (not stop at plan).

### 4.5 Kill-blind / isolated roles for residual SSV work

When residual hunting after known KIs (SEC-SSV-01..05):

- Run role frames (cluster owner, operator, staker, oracle coalition, liquidator) **without** preloading KI writeups as attack cookbooks.
- Accept only **new root** with e2e chain PoC; else refuse-code.
- Integrator (not frames) does de-dupe against known issues.

### 4.6 Prod / config bind as severity oracle

Tare bound Avalanche `maxNavAge`, TrustedCalls allowlist, live vault state.  
SSV should bind mainnet/testnet: network fee, liquidation thresholds, oracle set, upgrade initializer version — so “theoretical” lattice/oracle bugs get ops realism without inventing severity.

---

## 5. Ranked top 8 porting recommendations for `/workspace` SSV pen-test stack

Ordered by expected reduction of plan-theater / false-green risk and gain in detection power.

### 1. Honest-executor CI (skip budget + wired angles) — **P0**

**Port from:** domain-fuzzer telemetry monotone + freeze e2e-only discipline; ADHD ★ honest executor.  
**Do:** `SPECTER_STRICT=1` fails on missing handlers, skip-rate over budget, campaigns that never call `runPlan`/`executeSample`. Publish `{angles, wired, missing, skipBudget}` like Tare metrics dumps.  
**Where:** `test/pentest/validation/framework-honesty.test.ts`, `runner.ts`, `execute.ts`.

### 2. Mandatory shadow↔chain diff on every live fee step — **P0**

**Port from:** `TareGhostState.checkHard` after every handler action.  
**Do:** After deposit/withdraw/liquidate/migrate/EB update, compare `shadow-ledger/formulas.ts` burns and balances to harness; fail on unexplained delta (allowlist intentional packing only). Soft “balance ≥ liabilities” alone is forbidden as sole gate.  
**Where:** `shadow-diff.ts` + campaigns 01–03, 07.

### 3. Sticky token→tx live binding + ban mock-root for oracle paths — **P0**

**Port from:** adversarial scripted sequences + `CX_*` minimized product calls (not handler-only forever).  
**Do:** Interpret sticky grammar (`REG|EMPTY|MIGRATE|EB_*|MINE`) to real harness txs; under strict mode ban `mockSetEBRoot` for ORC paths; drive `boundaryCoalitions` on real `commitRoot`.  
**Where:** `sticky-live.ts`, sticky grammar campaign, campaign 04.

### 4. Break-glass canary / mutation kill-switch — **P0**

**Port from:** `CX_MED_MutationGuards` + anti-PoC map.  
**Do:** Inject wrong shadow formula or broken ClusterLib identity; CI must fail. Historical KI digs (pre-fix commit) go red under Specter when feasible.  
**Where:** `validation/canary-detector.test.ts`, optional `mutations.ts`.

### 5. Ghost conservation suite for SSV dual books (G* port) — **P1**

**Port from:** G0–G9 identities + G10 phase + extension oracles.  
**Do:** Define hard identities: dual cluster balance vs fees, operator eth/ssv earnings, staking `accEthPerShare` conservation, vUnits bounds, no negative packed fee mass; phase oracle for mid-migration / mid-EB-update if applicable. Soft: mark-drift / undercharge bps (SEC-SSV-03/05-shaped) never alone = High.  
**Where:** new `test/pentest/framework/invariants.ts` expansion + Foundry/Hardhat twin.

### 6. Twin-policy differential (honest vs lazy / dual-denom) — **P1**

**Port from:** `TareDomainFuzzer_TwinPolicy` (same seed, Honest vs Lazy).  
**Do:** Same action stream on (a) always-fresh EB/oracle vs (b) stale/lazy oracle; SSV vs ETH denom twins for asymmetry rows; assert spice/undercharge delta and hard conservation both modes.  
**Where:** campaign 07 contaminated + asymmetry matrix bind; Specter twin-world live.

### 7. Cap structural holes + explicit anti-fuzzer doc — **P1**

**Port from:** `ANTI-FUZZER-STRUCTURAL-HOLES.md` (≤5).  
**Do:** Document ≤5 protocol state classes Specter cannot enter (e.g. multi-cluster shared operator, mid-unstake cooldown lattice, real mainnet oracle timing). Optional one-shot generators only; no infinite angle backlog. Missing angle `VAL-SET-SHAPE` either wire or list as H*.  
**Where:** `docs/audit/` or `tools/ssv-specter/reports/anti-fuzzer-holes.md`.

### 8. Residual process: dual-track ledger + kill-blind + ship anti-dilution — **P1**

**Port from:** dual-track severity, kill-blind I1, isolated roles R5, submit-set decision, top10-evidence freeze bundle.  
**Do:**  
- Track A = confirmed KIs with live PoCs only.  
- Track B = residuals with refuse codes (`KI_BAN`, `OOS_TRUST`, `EXHAUSTED_NULL`, `APPROVAL_CLASS`).  
- Kill-blind residual days without preloading SEC-SSV writeups.  
- Evidence folder for judge/mainnet: e2e logs, pin, prod config snapshot, canary log — analogue of `top10-evidence`.  
**Where:** `docs/audit/` process memos + `test/pentest/reports/`.

---

## 6. What not to port blindly

| Tare artifact | Risk if cargo-culted onto SSV |
|---------------|-------------------------------|
| RWA role trust model | SSV trust (DAO owner, oracles, operators) differs; copy *process*, not trust tables |
| 24 spice hazards about 7540/NAV | Domain-specific; rebuild catalog from SSV SPEC.md / sticky EB / packing |
| Sherlock Medium ship set | Immunefi/mainnet programs use different severity; keep dual-track idea |
| Full Foundry domain_fuzzer copy | Specter is TS + Hardhat; port *patterns* (grammar, ghost, twin, minimizer), not Solidity wholesale |
| Goal of “10 Highs” | Tare proved quota pressure creates invention pressure — ban it |

---

## 7. Source map (quick)

| Topic | Path under `.learn/2026-07-tare-sherlock-audit/` |
|-------|--------------------------------------------------|
| Contest Q&A / scope | `README.md` |
| Audit workspace | `README-AUDIT.md`, `docs/PROGRAM-RULES.md` |
| Status / exit | `audit/STATUS.md`, `audit/findings/CAMPAIGN-EXIT-MEMO.md`, `SHIP-FREEZE.md` |
| Domain fuzzer | `audit/findings/DOMAIN-FUZZER.md` + suite under `tare-io__tare-contracts/test/domain_fuzzer/` |
| Threat / spice | `audit/findings/THREAT-MODEL-TOOLING.md` |
| Extension roadmap | `audit/findings/SUITE-EXTENSION-ROADMAP.md` |
| Anti-fuzzer | `audit/findings/ANTI-FUZZER-STRUCTURAL-HOLES.md` |
| Minimizer | `scripts/minimize_walk.md`, `DOMAIN-FUZZER-MINIMIZER.md` |
| Twin policy | `audit/findings/DOMAIN-FUZZER-TWIN-POLICY.md` |
| Kill-blind / roles | `KILL-BLIND-PASS-PROTOCOL.md`, `ISOLATED-ROLE-MEMORY-PROCESS.md` |
| False safety | `SPEC-VS-CODE-FALSE-SAFETY.md` |
| Top-10 cards | `audit/findings/TOP10-VALIDATED-ISSUE-CARDS.md` |
| Evidence bundle | `audit/scratch/top10-evidence/` |
| Proof config | `proof.yaml`, `proof/residuals/_INDEX.md` |

---

## 8. Bottom line

The Tare engagement is a **reusable hunt framework** because it couples:

1. **Proof inventory** with honest dispositions,  
2. **Domain-legal fuzz + hard ghosts**,  
3. **Spice hunting without severity laundering**,  
4. **Structural-hole accounting**, and  
5. **Freeze / evidence / refuse-code discipline**.

SSV Specter’s instruments already implement (2) and parts of (3) offline. The porting priority is to make Specter a **detector** (execute, shadow-diff, canary, live sticky) rather than a **plan generator** — the same honesty bar Tare applied when it froze at **0 novel Highs + 2 Mediums** instead of inventing findings.
