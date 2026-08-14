# Learn-Tare — notes from the Tare Sherlock engagement

**Cloned at:** `/workspace/.learn/2026-07-tare-sherlock-audit/`  
**Remote:** https://github.com/probelabs/2026-07-tare-sherlock-audit  
**Commit:** `f8374ea` (shallow)

Related SSV tooling: [`tools/ssv-specter/`](../../../tools/ssv-specter/), [`test/pentest/`](../../../test/pentest/), [ADHD validation](../ADHD-specter-framework-validation.md)

These notes distill the Tare contest **hunt / domain-fuzzer / Proof** workspace into portable patterns for SSV v2. **Process and tooling only** — not a refile of Tare MED findings.

## Research (explore agents)

| Doc | Focus | Agent lens |
|------|--------|------------|
| [01-domain-fuzzer.md](./01-domain-fuzzer.md) | Domain handler grammar, ghosts G0–G13, walks, minimizer, CX library | Domain fuzzer design |
| [02-poc-findings-pipeline.md](./02-poc-findings-pipeline.md) | PoC tiers, judge-pack, minimize-walk, residual refuse codes | audit_poc + findings |
| [03-proof-overlay-vectors.md](./03-proof-overlay-vectors.md) | proof.yaml overlay, vectors, residuals vs SSV ledger | Proof + vectors |
| [04-harness-agents-ci.md](./04-harness-agents-ci.md) | Multi-role fixtures, ghosts, CI tiers, contaminated worlds | helpers + CI |
| [05-methodology-and-porting.md](./05-methodology-and-porting.md) | Engagement philosophy, top10-evidence, **top-8 porting list** | README methodology |
| [06-port-completion-map.md](./06-port-completion-map.md) | **What was ported vs intentionally skipped** | Completion receipt |

## Highest-signal takeaways for SSV Specter

1. **Domain-legal moves + hard ghosts after every step** beat generic ABI noise.
2. **Spice (hunt priority) ≠ contest severity** — soft residuals stay soft; hard-fail only on conservation / untrusted net theft.
3. **Tiered CI** — fast = forced PoCs + seeds; long walks manual/nightly (`scripts/ci-ssv-specter.sh`).
4. **Walk dump → minimize → `CX_*` library** — deterministic replay of interesting walks.
5. **Anti-fuzzer structural holes (cap ≤5)** — explicit list of what Specter *cannot* see; forced suites.
6. **Honest null is valid** — freeze at 0 novel High; inventing severity is forbidden.
7. **`top10-evidence` is a freeze bundle**, not “10 Highs.”
8. Prefer **detector honesty** (execute + shadow-diff + canary + ghost) over plan-theater.

## Port status (2026-07-22)

| Tare | SSV Specter / pen-test | Status |
|------|-------------------------|--------|
| `TareGhostState` + post-step | `SsvGhostState` + `ghost-hook` in `execute` | **Ported** |
| Domain grammar | Sticky grammar + handlers + catalog | **Ported** |
| Scripted / biased walks | `scripted-walk` + `biased-walker` + WalkRecorder | **Ported** |
| Minimizer → CX | `minimizer.ts` + `scripts/minimize_walk.md` + `test/pentest/cx/` | **Ported** |
| ThreatCatalog + SpicyOracles | `threat-model/` (22 hazards, 11 templates) | **Ported** |
| Twin Honest/Lazy | `twin-policy/` + campaign 09 | **Ported** |
| Residuals refuse codes | `proof/residuals/` (8 closed) | **Ported** |
| Hunt NULL cards | `test/pentest/hunt/` | **Ported** |
| Anti-fuzzer ≤5 | `anti-fuzzer/holes.ts` H1–H5 | **Ported** |
| CI tiers | `scripts/ci-ssv-specter.sh` | **Ported** |
| Freeze bundle | `docs/audit/freeze/top10-evidence/` | **Ported** |
| Kill-blind roles | `docs/audit/KILL-BLIND-RESIDUAL-PROTOCOL.md` | **Ported** |
| Metrics dump | `metrics/telemetry.ts` | **Ported** |
| Foundry domain_fuzzer wholesale | — | **Skip** (TS/Hardhat by design) |
| RWA trust tables / “10 Highs” | — | **Banned** |

Full matrix: [06-port-completion-map.md](./06-port-completion-map.md).

## Upstream entrypoints

- Contest scope: `.learn/2026-07-tare-sherlock-audit/README.md`
- Audit workspace: `.learn/2026-07-tare-sherlock-audit/README-AUDIT.md`
- Domain fuzzer: `.learn/2026-07-tare-sherlock-audit/audit/findings/DOMAIN-FUZZER.md`
- CI tiers: `.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts/scripts/ci-domain-fuzzer.sh`
- Evidence freeze: `.learn/2026-07-tare-sherlock-audit/audit/scratch/top10-evidence/`
