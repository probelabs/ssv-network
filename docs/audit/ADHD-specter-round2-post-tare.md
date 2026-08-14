# ADHD memo — Specter validation round 2 (post-Tare port)

**Role:** `adhd` (explicit opt-in)  
**Pack:** `suite-exhaustion`  
**Mode:** `full` (5 isolated frames → critic)  
**Date:** 2026-07-22  
**Evidence class:** **review** (framework honesty — not product Highs)  
**Prior memo:** [ADHD-specter-framework-validation.md](./ADHD-specter-framework-validation.md)

---

## 1. Brief

**Problem P:** After Tare ports (ghosts, threat catalog, walks, CX, residuals, twin-policy, CI tiers), re-validate whether Specter/pen-test is still **plan-theater / false-green** or now a load-bearing detector.

**Stakes:** Upgrade/mainnet sign-off on “Specter green” while hard ghosts cannot fire and skip budgets defeat strict mode.

**Frames:** competitor · inversion · remove-assumption · speedrunner · 3am-on-call (+ orchestrator greps).

---

## 2. Wide set (new residual false greens)

| ID | Finding | W | Evidence |
|----|---------|---|----------|
| **A1** | Campaigns hard-code `maxSkipRatio: 0.95` **even under SPECTER_STRICT** — defeats 0.5 strict default | **9.4** | `01–04-*.campaign.test.ts` before fix |
| **A2** | Live ghost snapshot always `explicitVUnits: 0n`; no op earnings → G3/G10/G1 rarely fire on execute path | **9.1** | `ghost-hook.ts` pre-fix |
| **A3** | `clustersOnly: true` skipped ghost on staking worlds (G2/G6 blind) | **8.6** | `execute.ts` adaptSurfaceHandler |
| **A4** | Campaign 07 green on “not all skip” while matrix was majority `IncorrectClusterState` fails | **9.0** | CI log matrix + soft assert |
| **A5** | VAL-SET-SHAPE “pass” is offline table only — looks wired, not live register | **7.8** | `validator-handlers.ts` |
| **A6** | Anti-fuzzer H1/H2/H5 forced suites **not** in fast CI (disk existence ≠ run) | **8.2** | `ci-ssv-specter.sh` vs `holes.ts` |
| **A7** | Shadow-diff only on deposit/withdraw handlers — not mine/liq/migrate fee steps | **8.0** | `cluster-handlers.ts` call sites |
| **A8** | Freeze `specter-pentest.log` still placeholder prose | **6.5** | `docs/audit/freeze/top10-evidence/` |
| **A9** | Canary proves *formula assert* red, not ClusterLib bytecode mutation red | **7.5** | `canary-detector.test.ts` |
| **A10** | Campaign 09 twin-policy almost entirely offline | **7.0** | `09-twin-policy.campaign.test.ts` |
| **A11** | **`executeSample` = first-N after alpha sort** → 01 only `CL-DEPOSIT`, 02 only `COMPOSE-FEE-ORACLE`, 04 only `DAO-PARAM-BOUNDS` | **9.7** | reports + `executeSample` pre-fix |
| **A12** | `finding` never fails campaign (even ghost hard) | **9.0** | `assertSkipBudget` comment |
| **A13** | Harness G1 getters wrong names (`getOperatorEarnings` vs `getOperatorEthSnapshot`) | **8.5** | harness + ghost-hook |

Scores: novelty/viability/fit weighted ~same as round 1.

---

## 3. Converge — ★ pick

**Round-2 honest executor repair (ship this session):**

1. **`sampleSkipBudget()`** — strict ⇒ maxSkip ≤ 0.5; ban hard-coded `0.95` under STRICT (campaigns 01–04 + honesty test).
2. **Deepen `snapshotFromWorld`** — `getClusterVUnits`, operator earnings when present, staking principal/accEthPerShare; ghost on all world kinds.
3. **Campaign 07** — angle×world pairing + require sticky finding/pass + fail-mass gate.
4. **Honesty tests** — encode A1/A5/A6/A8 as permanent gates.
5. **ADHD inventory doc** — this file (debt A7–A10 still open).

### Traps discarded
| Trap | Why |
|------|-----|
| Invent High from SEC-SSV refile | No new root |
| Fail CI on every 07 IncorrectClusterState without pairing | Harness noise ≠ detector |
| Require H1 full-network in PR fast | Documented hole; specialized job |

---

## 4. Claim → counter-evidence (inversion table)

| Marketing claim | Counter-evidence | False green path |
|-----------------|------------------|------------------|
| Ghost after every step | Hollow snap; staking skipped | Underfund / sticky vUnits invisible |
| SPECTER_STRICT tightens skips | Explicit `maxSkipRatio: 0.95` in campaigns | Full tier still 95% skip OK |
| Contaminated campaign covers multi-cluster | Cartesian product → fail spam | Green without residual signal |
| Catalog fully wired | VAL-SET-SHAPE offline table | Shape law never hits registerValidator |
| Anti-fuzzer forced suites | Fast CI only pen-test paths | H1/H2/H5 never run in PR |
| Freeze evidence | Placeholder log | Judge pack without receipt |

---

## 5. Fixes applied (this round)

| Fix | Path |
|-----|------|
| `sampleSkipBudget()` | `test/pentest/framework/execute.ts` |
| Campaigns 01–04 use helper | `campaigns/01..04-*.ts` |
| **`stratifyCellsByAngle` in `executeSample`** (A11) | `execute.ts` |
| Ghost snap: vUnits + `getOperatorEthSnapshot` + `getDaoEthBalance` | `ghost-hook.ts` |
| Ghost on staking (not clustersOnly) | `execute.ts` |
| Campaign 07 pairing + signal gates | `07-contaminated.campaign.test.ts` |
| Honesty gates (skip/stratify/holes/VAL/freeze) | `validation/framework-honesty.test.ts` |

---

## 6. Open debt (Track B — refuse inventing product bugs)

| Debt | refuse / reopen |
|------|-----------------|
| A7 shadow-diff every fee step | reopen: wire liq/migrate/mine in handlers |
| A9 ClusterLib mutation canary | reopen: optional hardhat compile inject job |
| A10 live twin-policy | reopen: contaminated + liquidate under Lazy skip |
| H1 full commitRoot in pen-test world | anti-fuzzer H1 reopen_if |
| Real freeze log capture | operator runs `ci full \| tee specter-pentest.log` |

---

## 7. Sign-off rule (3am)

**Do not** ship on “fast CI green” alone if:

1. `SPECTER_STRICT=1` was never run, **or**
2. Campaign 06 KI live repros were skipped, **or**
3. You only read threat-catalog spice scores without CX/ghost hard.

**May** treat fast green as **regression floor** for instruments + KI CX + sticky live — not full protocol coverage.

---

## 8. Bottom line

Round 1 fixed plan-theater at the **catalog/handler/execute** layer.  
Round 2 found the ports re-introduced **skip-budget defeat**, **hollow ghosts**, and **fail-mass green** on contaminated matrices. Those three are fixed; remaining items are honest structural holes / specialized jobs — not silent greens.
