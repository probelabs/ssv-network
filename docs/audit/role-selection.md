# Proof role selection for SSV Network bug hunting

## Selected (hunting)

| Role | Why applicable |
|------|----------------|
| **auditor** | External adversarial second opinion; Immunefi packaging stance |
| **protocol-accounting-audit** | Core fit: staking, fees, balances, EB units, liquidations, registries |
| **security** | Hostile input: reentrancy, callbacks, bulk ops, oracle, authz |
| **amm-defi-audit** | Partial fit: conservation, rounding, fee/burn economics, empty-supply rewards (not LO/CLMM) |

## Not selected (this pass)

| Role | Why skipped |
|------|-------------|
| clmm-limit-order-audit | No tick book / match_limit_order |
| bridge-audit | No cross-chain bridge surface |
| wallet-extension-audit / zk-circuit-audit | Wrong product shape |
| formal-proof | Go-only FV; Solidity overlay only |
| onboard / coverage / govern / debt-review / hazard-analysis / spec-* | Process/ledger roles — not primary bug hunt |
| pipeline | Meta-router; we already chose targets |
| continuous-audit / pr-review / history-mine | Diff/history focused |

## Additional pass

| Pass | Why |
|------|-----|
| **code-signal manual triage** | All 233 OpenGrep findings reviewed location-by-location for TP/FP |
