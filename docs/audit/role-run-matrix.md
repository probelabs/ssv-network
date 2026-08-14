# Proof role RUN/SKIP matrix — SSV Network overlay

**Project:** ssv-network Solidity DVT / staking (`overlay_audit`)  
**Date:** 2026-07-21  
**Config:** `audit.evidence_strict: true`, `fail_level: warn`, MC/DC queue thresholds all `0`

Load doctrine with `proof role show <name> --format agent`. Exit = role’s stated `proof audit --check …` green (0 errors / 0 warnings), or honest KI/debt.

| Role | Decision | Reason / status |
|------|----------|-----------------|
| **pipeline** | RUN | Meta-router; used for routing under owner stance |
| **onboard** | SKIP (done) | Spec skeleton already exists (9 REQs STK/SYS/SW/INT) |
| **spec-review** | RUN (done) | Exit pack green earlier this engagement |
| **spec-conformance** | RUN (done) | Grounded reviews REVIEW-3..10; negatives present |
| **hazard-analysis** | RUN (done) | All 9 REQs `hazard_review` @ catalog 1.7.0; vectors closed |
| **coverage** | RUN (done) | Exit green under evidence_strict; 106 evidence cells |
| **govern** | RUN (done) | Approvals / suspect / verification_state clean |
| **debt-review** | RUN (done) | SEC-SSV-01..05 honesty; evidence debt closed |
| **formal-proof** | RUN (done, partial) | FRETish realize/consistency/vacuity green |
| **auditor** | RUN (done) | KI floor green; no approve/waive from auditor stance |
| **protocol-accounting-audit** | RUN (done) | No new Med+; PA-01 remains SEC-SSV-05 |
| **security** | RUN (done) | Negatives + reentrancy/authz witnesses green |
| **attack-composition-audit** | RUN (done) | Multi-step composition; 0 new Med+; docs/audit/role-attack-composition-audit.md; exit $SCRATCH/role-attack-exit.txt |
| **semi-trusted-bounds-audit** | RUN (done) | Fee/DAO bounds + false-safety; docs/audit/role-semi-trusted-bounds-audit.md; exit $SCRATCH/role-semi-trusted-exit.txt |
| **trust-collapse-audit** | RUN (done) | T-High owner/oracle blast radius; docs/audit/role-trust-collapse-audit.md; exit $SCRATCH/role-trust-collapse-exit.txt |
| **signals-hunt-audit** | RUN (done) | Hunt-rank board clean; exit checks green; 0 new TP |
| **submission-validator** | RUN (done) | SEC-SSV-01/03/05 packaging + known_issue_complete green |
| **amm-defi-audit** | RUN (partial/done) | Conservation / empty-supply / rounding only — no LO/CLMM; see `role-amm-defi-audit.md` |
| **foundry-halmos-audit** | SKIP (light) | forge present; **halmos not installed** — see `role-foundry-halmos-audit.md` |
| **method-flip** | RUN (light/done) | Fee/EB bounds documented; `role-method-flip-note.md` |
| **continuous-audit** | SKIP | No “since last reviewed commit” campaign in this goal |
| **pr-review** | SKIP | No single PR delta scope for this goal |
| **history-mine** | SKIP | Optional provenance; not required for exit |
| **clmm-limit-order-audit** | SKIP | No tick book / match_limit_order |
| **bridge-audit** | SKIP | No cross-chain bridge |
| **wallet-extension-audit** | SKIP | No wallet/signing UX |
| **zk-circuit-audit** | SKIP | No ZK circuits |
| **solana-anchor-audit** | SKIP | Not Solana |
| **cosmos-sdk-audit** | SKIP | Not Cosmos SDK |
| **extension-plugin-audit** | SKIP | No Uniswap-style plugins |

## Logs

Per-role exit logs: `{SCRATCH}/role-*.log` under implementer scratch when executed in this goal pass.
