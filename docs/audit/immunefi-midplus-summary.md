# SSV Network — Immunefi Mid+ filter summary

**Date:** 2026-07-10 (updated multi-role + signals pass)  
**Overlay:** ReqProof `overlay_audit` in this repo (`proof.yaml`, `specs/`, `proof/`)  
**Sensors:** OpenGrep solidity packs → **233 signals** (manual triage complete)  
**Roles:** auditor, protocol-accounting-audit, security, amm-defi-audit + code-signal triage  
**Consolidation:** `docs/audit/multi-role-signals-summary.md`

## Immunefi filter (SSV Network program norms)

| Keep if | Discard if |
|---------|------------|
| In-scope smart contracts under `contracts/**` (prod) | Mocks, test harnesses, docs-only |
| Medium+ impact (grief, temp freeze, theft of gas, fund freeze/theft) | Info/style, pure admin misconfig without unprivileged path |
| Reachability stated | No attacker model |

## Findings retained

| ID | Severity | Immunefi eligible? | Path |
|----|----------|--------------------|------|
| **SEC-SSV-01** | **Medium** | **Yes** (confirm live pending fee requests) | `proof/known-issues/SEC-SSV-01.yaml` — upgrade fee-declaration guard |
| **SEC-SSV-03** | **Medium** | **Yes*** | `proof/known-issues/SEC-SSV-03.yaml` — empty remove/re-register EB reset fee undercharge (*check SSV-4 known list*) |
| **SEC-SSV-05** | **High** (worst-case) | **Yes** | `proof/known-issues/SEC-SSV-05.yaml` — SSV sticky EB → migrate phantom operator/DAO vUnits (shared-pool drain) |
| SEC-SSV-02 | Low | No | `proof/known-issues/SEC-SSV-02.yaml` — empty cSSV fee orphan |
| SEC-SSV-04 | Low | No | `proof/known-issues/SEC-SSV-04.yaml` — liquidate without latest EB |

## Agent + role reports

- `docs/audit/agent-staking-eb.md` — early empty Med+ on staking/EB
- `docs/audit/agent-clusters-operators.md` — Quantstamp fixes; residuals
- `docs/audit/agent-upgrade-proxy.md` — UP-01 Medium migration residual
- `docs/audit/manual-hunt-notes.md` — post-agent manual deep-read (SEC-SSV-03/04)
- **`docs/audit/role-*.md`** — multi-role hunt (2026-07-10)
- **`docs/audit/role-signals-manual-review.md`** — 233/233 signal triage
- **`docs/audit/multi-role-signals-summary.md`** — this-pass consolidation

## Code signals (top drivers)

| Rule | Count | Manual disposition theme |
|------|------:|--------------------------|
| solidity.unsafe-narrow-cast-reviewed | 56 | FP_SAFE packing |
| solidity.access-control-state-mutation | 44 | FP_SAFE + interface OOS |
| solidity.block-dependence | 38 | mostly FP; 6 TP_OBLIGATION → SEC-SSV-01 |
| solidity.fixed-point-split-rounding | 17 | mostly FP; SEC-SSV-02 obligation |
| solidity.eth-value-flow | 10 | TP_OBLIGATION / FP CEI |
| solidity.erc20-value-flow | 8 | FP_SAFE |
| solidity.reentrancy-boundary | 1 | TP_OBLIGATION evidence |

**Signal TP_BUG (new): 0.** Full checklist: `docs/audit/signal-manual-checklist.md`.

## Count for verifier

- **Medium+ Immunefi-eligible candidates retained: 3** (SEC-SSV-01, SEC-SSV-03, **SEC-SSV-05**).
- **Low/non-eligible recorded: 2** (SEC-SSV-02, SEC-SSV-04).
- **New this multi-role pass: SEC-SSV-05** (protocol-accounting-audit only; other roles + sensors found no additional Med+).
- **Tripwires:** `node scripts/audit/verify-sec-ssv-01-fee-scale.mjs`, `node scripts/audit/verify-sec-ssv-03-eb-reset.mjs`
- **Integration tests:**  
  `npx hardhat test test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts`  
  Worst-case pins: fee min→max (~43k×); MAX_EB 64× undercharge; **MAX_EB phantom vUnits + unfunded operator accrual**.  
  See `docs/audit/worst-case-severity.md`.
