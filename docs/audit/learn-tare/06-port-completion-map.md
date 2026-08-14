# Tare → SSV Specter port completion map

**Date:** 2026-07-22  
**Rule:** Port *patterns*, not RWA trust tables or “10 Highs” quota.

---

## Completion matrix

| Tare artifact | SSV port | Status | Path |
|---------------|----------|--------|------|
| TareGhostState G0–G9 hard / soft | SsvGhostState G0–G7 hard, G10–G13 soft | **Done** | `tools/ssv-specter/ghosts/` |
| checkHard after every handler | ghost-hook in execute | **Done** | `test/pentest/framework/ghost-hook.ts`, `execute.ts` |
| TareDomainHandler grammar | Sticky grammar + handlers + catalog | **Done** | `sticky-grammar/`, `test/pentest/framework/handlers/` |
| ScriptedWalk | Scripted walks | **Done** | `walks/scripted-walk.ts` |
| TareBiasedWalker | Biased walker | **Done** | `walks/biased-walker.ts` |
| WalkRecorder + minimize | Walk recorder + minimizer + recipe | **Done** | `walks/walk-recorder.ts`, `minimizer.ts`, `scripts/minimize_walk.md` |
| ThreatCatalog | SSV threat catalog (22 hazards) | **Done** | `threat-model/catalog.ts` |
| SpicyOracles | Spicy oracles (theft hard / undercharge soft) | **Done** | `threat-model/spicy-oracles.ts` |
| HazardTemplates | Hazard templates (11) | **Done** | `threat-model/hazard-templates.ts` |
| TwinPolicy Honest/Lazy | Twin policy + campaign 09 | **Done** | `twin-policy/modes.ts`, `campaigns/09-*` |
| Anti-fuzzer ≤5 holes | H1–H5 + forced suites | **Done** | `anti-fuzzer/` |
| CX_* + MutationGuards | CX_SEC_SSV_03/05 + MutationGuards | **Done** | `test/pentest/cx/` |
| Residuals refuse codes | `proof/residuals/R-*.yaml` + `_INDEX` | **Done** | `proof/residuals/` |
| Hunt NULL cards | NULL_Hunt_Card + tests | **Done** | `test/pentest/hunt/` |
| Kill-blind / R5 roles | Process protocol | **Done** | `docs/audit/KILL-BLIND-RESIDUAL-PROTOCOL.md` |
| Metrics dump | metrics/telemetry | **Done** | `metrics/telemetry.ts` |
| ci-domain-fuzzer tiers | ci-ssv-specter.sh fast/extended/nightly/full | **Done** | `scripts/ci-ssv-specter.sh` |
| top10-evidence freeze | freeze bundle + prod bind | **Done** | `docs/audit/freeze/top10-evidence/` |
| Submit-set anti-dilution | SUBMIT-SET-DECISION (0 novel High) | **Done** | freeze |
| Shadow / GlobalConservation | shadow-ledger + shadow-diff | **Done** | `shadow-ledger/`, `shadow-diff.ts` |
| Extension = new oracles | sticky-live, contaminated, coupling | **Done** | campaigns 07/08, sticky-live |
| Canary / mutation | canary-detector + CX_MutationGuards | **Done** | validation + cx |
| Prod config bind | prod-config-bind.md | **Done** (skeleton pin) | freeze |
| Domain fuzzer Foundry copy | **Not ported** (by design) | Skip | TS/Hardhat Specter |
| 24 RWA spice hazards | Rebuilt SSV domain | **Done** | catalog |
| Quota ≥10 Highs | **Banned** | Done | discipline flags |

---

## Intentionally not cargo-culted

- RWA Investor/IM trust tables  
- Foundry `invariant_*` infinite loops in PR CI  
- Soft Lazy dilution as High  
- Inventing Highs to fill a quota  

---

## Remaining stretch (honest, not blocking “port everything”)

| Item | Why deferred |
|------|----------------|
| Full-network ORC under SPECTER_STRICT without skip | Anti-fuzzer H1; needs full SSVNetwork fixture in pen-test world |
| Mainnet live RPC pin filled | Requires ops secrets / MAINNET_RPC_URL session |
| Auto DDMin minimizer | Tare also hand-minimized intentionally |
| Live multi-owner scale for H4 | Contaminated campaign samples; scale is fork/nightly |

---

## CI command

```bash
bash scripts/ci-ssv-specter.sh fast
```
