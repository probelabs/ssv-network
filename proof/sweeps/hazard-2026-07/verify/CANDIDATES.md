# Surviving novel candidates for adversarial verify

## Already known (do NOT re-verify as novel)
- SEC-SSV-01 legacy fee execute as ETH
- SEC-SSV-02 empty cSSV accEthPerShare skip
- SEC-SSV-03 empty ETH EB reset to 32 baseline
- SEC-SSV-04 liquidate stale EB
- SEC-SSV-05 sticky SSV EB + migrate phantom vUnits + shared pool drain composition
- Shared-pool insolvency from floor(cluster)=0 vs full operator accrual → composition/consequence of 05 / domain residual
- Oracle max-EB auto-liq → oracle T-track
- DAO unbounded fee / zero liquidation collateral → owner T-track

## Verify these

### C1 — SSV updateBalanceSSV uint64 overflow freezes exits
Claim: ClusterLib.updateBalanceSSV / isLiquidatable multiplies index deltas × validatorCount into uint64; large count × long idle reverts and freezes liquidateSSV, migrateClusterToETH, SSV views.
Severity claimed: high
Files: contracts/libraries/ClusterLib.sol, SSVClusters.sol liquidateSSV/migrate

### C2 — ensureETHDefaults applies DEFAULT_OPERATOR_ETH_FEE immediately
Claim: First ETH path for legacy paid operators sets ethFee=DEFAULT without declare/execute window or maxFeeIncrease check.
Severity claimed: medium
Files: OperatorLib.ensureETHDefaults, call sites

### C3 — Whitelisting-contract address short-circuits ACL
Claim: if operatorsWhitelist[op]==msg.sender, registration allowed without isWhitelisted() ACL.
Severity claimed: medium
Files: OperatorLib.updateClusterOperatorsOnRegistration

### C4 — getBurnRateSSV silent uint64 truncation
Claim: SSVViews.getBurnRateSSV casts burn to uint64 without check → underreports burn, delays liquidations.
Severity claimed: medium
Files: SSVViews.sol getBurnRateSSV

### C5 — commitRoot accepts bytes32(0)
Claim: Zero root accepted; latestCommittedBlock advances; subsequent EB updates RootNotFound / bricked.
Severity claimed: medium (oracle capability)
Files: SSVDAO commitRoot / propose path

### FP-R — Whitelist reentrancy double-pay (EXPECT REFUTE)
Claim: isWhitelisted callback reenters removeOperator and double-pays. Interface is `view` → STATICCALL cannot SSTORE.
