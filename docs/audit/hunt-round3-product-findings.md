# Product hunt round 3 — results (2026-07-22)

**Goal:** Find new real Medium/High product issues; document via proof CLI; expand tests.  
**Rule:** Do not invent Highs; do not refile SEC-SSV-01…05 under new names; do not “fix” production code.

## Verdict

| Metric | Result |
|--------|--------|
| **New independent Medium+ KnownIssues** | **0** |
| **New Low KnownIssues** | **0** |
| **Retained open KIs** | SEC-SSV-01 (Med), 02 (Low), 03 (Med), 04 (Low), **05 (High)** |
| **Hunt residual** | `proof/residuals/R-hunt-round3-null.yaml` (closed, 0 novel Med+) |

Three surface agents (staking / cluster+liq / operators+oracle) + orchestrator source read: **no new untrusted fund path** that clears Med+ beyond the known set.

## Product known issues (ship_with_known_issue)

| ID | Severity | One-line |
|----|----------|----------|
| SEC-SSV-01 | Medium | Pre-upgrade fee request can execute as ETH fee (incomplete upgrade guard) |
| SEC-SSV-02 | Low | Empty cSSV supply orphans network fee from `accEthPerShare` |
| SEC-SSV-03 | Medium | ETH empty-remove zeros EB → re-register fee undercharge |
| SEC-SSV-04 | Low | `liquidate()` ignores latest EB root (stale snapshot) |
| SEC-SSV-05 | **High** | SSV sticky EB + empty (or partial) migrate → phantom op/DAO vUnits → shared-pool drain |

## Near-misses (not filed as new KIs)

| Candidate | Disposition |
|-----------|-------------|
| First staker steals orphan yield | **False** — SEC-SSV-02 orphans permanently; not first-staker mint |
| Claim dust SPEC redistribute | **Info** — micro orphan, not Med+ |
| ETH partial remove overpay | **Self-harm** until oracle (opposite of 03) |
| Stale-**high** wrongful liquidate | **Same root as SEC-SSV-04** — do not refile |
| SSV partial sticky migrate | **Same root as SEC-SSV-05** — test expanded |
| Post-upgrade fee execute without increase recheck | **By design** after declare; only Med with SEC-SSV-01 path |
| Under-quorum / proof forge | Needs **ORACLE_TRUST** — residual closed-null |
| migrate / deposit missing nonReentrant | CEI + fixed token — closed-null for Med+ |
| Framework ADHD false-greens | **Tooling only** — not product KIs |

## Test suite expansion (evidence, not product fixes)

| Change | Role |
|--------|------|
| `test/integration/audit/sec-ssv-04-stale-eb-liquidate.test.ts` | **New** Hardhat suite for SEC-SSV-04 (root gate contrast) |
| SEC-SSV-05 PARTIAL case in `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` | Same root; overstated deviation after remove-one |
| `proof known-issue edit SEC-SSV-04` | Reproducer command + hunt note |
| `proof known-issue edit SEC-SSV-05` | Partial variant note |
| `proof residual new R-hunt-round3-null` | Honest null certificate |

```bash
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-04-stale-eb-liquidate.test.ts \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
# 10 passing
```

## What “more vectors” means from here

Further Med+ discovery needs **new root assumptions**, not more walks of sticky empty migrate:

1. Mainnet live pin of pending `OperatorFeeChangeRequest` (SEC-SSV-01 live residual).  
2. Composition with real multi-oracle full network under SPECTER_STRICT (anti-fuzzer H1).  
3. Fork fee-dust long runs (H2) — yield dust, rarely Med+.  
4. Kill-blind days without preloading KI cookbooks (process), still require e2e PoC.

## ADHD / Specter note (for clarity)

Earlier ADHD findings were **audit-tool false greens**, not product bugs. They were not filed as KnownIssues and must not be sold as Immunefi severity.
