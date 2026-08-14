# Role: foundry-halmos-audit (light) — SKIP Halmos

**Date:** 2026-07-21  
**Decision:** **SKIP Halmos symbolic campaign** (tool not installed); document inventory only.

## Tool inventory

| Tool | Status | Path / notes |
|------|--------|--------------|
| **forge** | Present | `/tools/foundry/bin/forge` — Foundry 1.7.1 |
| **halmos** | **Not installed** | `halmos: command not found` (not under `/tools` or PATH) |
| **echidna** | Config present | `test/echidna/` suites + `run-echidna.sh`; binary may be env-dependent |

## Why SKIP (honest)

Role procedure requires sequential, memory-capped Halmos on property suites. Without the `halmos` binary, no symbolic campaign can be run. **Do not fake green Halmos results.**

## Property / symbolic inventory (if wired later)

| Suite area | Location | Suggested single-suite command (when halmos available) |
|------------|----------|--------------------------------------------------------|
| Accounting / fees | `test/echidna/SSVAccountingEchidna.sol` | Prefer Echidna first: `./test/echidna/run-echidna.sh` (memory-capped) |
| Operator fee gov | `test/echidna/SSVOperatorFeeGovEchidna.sol` | One suite at a time |
| EB proofs | `test/echidna/SSVEBProofEchidna.sol` | One suite at a time |
| Staking lifecycle | `test/echidna/echidna.staking.lifecycle.yaml` | Config-driven |
| Clusters lifecycle | `test/echidna/echidna.clusters.lifecycle.yaml` | Config-driven |

Foundry build: `forge build` (available). No Halmos `// forge-test` symbolic targets were inventoried as first-class in-repo Halmos configs.

## Mapping to vectors / KIs

| Concern | Disposition without Halmos |
|---------|----------------------------|
| Fixed-point / fee scale | Covered by unit tests + `V-SSV-FIXED-POINT-SCALE` → SEC-SSV-01 |
| Sticky EB | Reproducers + `V-SSV-sticky-eb-empty` → SEC-SSV-03/05 |
| Conservation | `V-SSV-TOKEN-CONSERVATION`, `V-STK-CSSV-CONSERVATION` closed-null |
| Reward index | `V-STK-REWARD-INDEX` closed-ki → SEC-SSV-02 |

Green unit/integration tests **do not** substitute for Halmos; they are independent mechanical evidence.

## Guardrails observed

- Did **not** spawn parallel Halmos agents.  
- Did **not** claim symbolic exhaustion.  
- Optional follow-up: install Halmos in CI image, run **one** suite with cgroup/memory cap, attach `proof/evidence/*-halmos.yaml` if added.

## Exit

**SKIP with reason documented.** Role exit checks (`known_issue_complete`, `unresearched_p0_vectors`, `vector_campaign_hygiene`) remain project-level and are green via other roles; this role contributes inventory + honest non-execution note only.
