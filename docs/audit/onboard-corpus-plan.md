# Onboard corpus expansion plan (2026-07-22)

Prior state: **9** thin overlay REQs (1 STK + 5 SYS + 1 SW + 2 INT). That skipped real **onboard** breadth.

Source: `onboard` role + `$SCRATCH/onboard-enumerations.md`.

## Stakeholders → STK (new + keep)

| ID | Persona | Focus |
|----|---------|--------|
| STK-REQ-260709-SSV1 | Cluster owner (keep) | Cluster balance / fees / liquidation survival |
| STK-REQ-260722-0PR1 | Operator | Earnings accrual + fee schedule + whitelist access |
| STK-REQ-260722-STK1 | SSV staker / cSSV holder | Stake/unstake/claim ETH rewards |
| STK-REQ-260722-71Q1 | Liquidator / network health | Permissionless liquidation keeps pool solvent |
| STK-REQ-260722-G0V1 | DAO / protocol owner | Parameter + oracle set governance |
| STK-REQ-260722-0RC1 | Oracle operator | EB root commit honesty / quorum |

## SYS (product surfaces — new, satisfy STKs)

| Proposed title | Component | Parent STK(s) |
|----------------|-----------|---------------|
| Deposit ETH/SSV into cluster | clusters | SSV1 |
| Withdraw cluster balance | clusters | SSV1 |
| Liquidate ETH/SSV cluster | clusters | SSV1, LIQ1 |
| Reactivate liquidated cluster | clusters | SSV1 |
| Migrate cluster SSV→ETH | clusters | SSV1 |
| Update cluster EB via merkle root | clusters | SSV1, ORC1 |
| Register/remove validators | validators | SSV1, OPR1 |
| Exit validators | validators | SSV1 |
| Register/remove operator | operators | OPR1 |
| Operator fee declare/execute/cancel/reduce | operators | OPR1, GOV1 |
| Withdraw operator earnings ETH/SSV | operators | OPR1 |
| Operator whitelist / private mode | operators | OPR1, GOV1 |
| Update network fee + withdraw DAO earnings | dao | GOV1 |
| Update liquidation / fee-governance params | dao | GOV1, LIQ1 |
| Commit EB root + replace oracle + quorum | dao | ORC1, GOV1 |
| Stake SSV / request unstake / withdraw unlocked | staking | STK1 |
| Claim ETH staking rewards | staking | STK1 |
| cSSV transfer settles rewards | staking | STK1 |

Keep coarse SYS-REQ-260709-C7S1-* as umbrella guarantees where still valid; new SYS are finer observable behaviors.

## SW (one per primary component)

| Component | Notes |
|-----------|--------|
| SSVClusters | cluster lifecycle module |
| SSVOperators | operator module |
| SSVValidators | validator module |
| SSVDAO | dao/oracle module |
| SSVStaking | staking module |
| SSVOperatorsWhitelist | whitelist module |
| ClusterLib | library |
| OperatorLib | library |
| ValidatorLib | library |
| ProtocolLib | library |
| CoreLib | keep CRX1 |
| SSVPackedLib | packing |
| CSSVToken | cSSV mint/burn auth |
| SSVNetwork proxy | UUPS routing |

## INT (boundaries)

| Boundary | Notes |
|----------|--------|
| clusters↔operators fee | keep XF01 |
| modules↔CoreLib | keep M7B2 |
| proxy↔modules delegatecall | new |
| validators↔clusters | new |
| staking↔CSSV | new |
| operators↔whitelist | new |
| dao↔oracle voting | new |
| clusters↔EB roots | new |

## Guardrails
- Breadth only: description + FRETish optional light; no full obligation/MC/DC explosion in onboard.
- Use `proof req new` with canonical IDs.
- Link satisfies/parent so levels_connected holds.
