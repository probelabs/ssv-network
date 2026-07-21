# Manual adversarial hunt notes (post multi-agent)

Date: 2026-07-09  
Method: direct source reading of modules/libraries (same style as Raydium LO match work), not only OpenGrep/agents.

## Surfaces walked

| Surface | Focus |
|---------|--------|
| `ClusterLib` | `updateBalanceWithEB`, liquidatable thresholds, implicit vs explicit vUnits |
| `OperatorLib` | snapshot accrual, deviation model, whitelist |
| `SSVClusters` | liquidate, withdraw, deposit, reactivate, migrate, `updateClusterBalance` |
| `SSVValidators` | bulk register/remove, empty-cluster EB zeroing |
| `SSVOperators` | fee declare/execute/reduce, removeOperator, earnings withdraw |
| `SSVStaking` / `CSSVToken` | 1:1 mint, empty supply fees, transfer hook, claim dust |
| `SSVDAO` | `commitRoot` equal-weight freeze, quorum |
| `ProtocolLib` | DAO earnings / network fee index |

## New / reinforced findings

| ID | Severity | Immunefi | Summary |
|----|----------|----------|---------|
| **SEC-SSV-03** | **Medium** | **Yes*** | Empty remove → re-register resets explicit EB → fee undercharge (SSV-4 residual, unprivileged owner) |
| SEC-SSV-04 | Low | No | `liquidate()` without latest EB (SSV-18 residual) |
| SEC-SSV-01 | Medium | Yes* | Upgrade fee-request guard (prior) |
| SEC-SSV-02 | Low | No | Empty cSSV fee orphan BUG-6 (prior) |

\*Confirm Immunefi known-issue exclusions for Quantstamp residuals.

## Near-misses (not filed as Mid+)

1. **operatorEthVUnits full delta per operator** — looks 4× wrong; correct for DVT (each operator charges full cluster EB × own fee). FLOWS documents this.
2. **`rescueERC20` on module without onlyOwner** — proxy entry is `onlyOwner`; funds live on proxy via delegatecall.
3. **CSSV `onCSSVTransfer`** — CSSV constructed with **proxy** address; mint path skips hook when `msg.sender == proxy`.
4. **`uint192(amount)` on unstake** — truncation if amount > 2^192; impractical vs SSV supply.
5. **Equal-weight oracles** — trust model; not unprivileged.
6. **withdraw inactive skips fee settle** — intentional for liquidated; deposit to liquidated allowed for reactivate funding.
7. **Pool shortfall if liquidators lag (SSV-10)** — operational assumption, not new exploit gadget.

## Why multi-agent alone was insufficient

Agents correctly flagged “team accepted SSV-4” and stopped. Manual pass **re-opened** it as an Immunefi-facing Medium because:

- path is still in production code;
- attacker is **cluster owner** (not admin);
- impact is **economic underpayment** of operators/network fee (griefing / theft of service);
- `minBlocksBetweenUpdates = 0` on mainnet does **not** remove oracle-lag window.

## Proof obligations touched

- `protocol_accounting_invariants_preserved`
- `fixed_point_rounding_reviewed` / EB dual schedule
- `empty_liquidity_reward_time_reviewed` (empty stake fees)
- `state_transition_preconditions_reviewed` (upgrade fee requests)
- `reentrancy_protected` (spot-check CEI + guards — no new Med+)
