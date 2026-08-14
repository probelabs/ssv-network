# SSV Network v2.0.0 — DeFi Onboard Enumerations

Production scope: `contracts/` excluding `contracts/test/`, mocks, harnesses, and deprecated code.  
Citations use `file:function` (implementation site; external entry is always via `SSVNetwork` / `SSVNetworkViews` proxy `delegatecall` unless noted).

---

## Stakeholders (personas)

| Persona | Role in system | Primary touchpoints |
|---|---|---|
| **Protocol owner / DAO** | Ownable2Step owner on `SSVNetwork`; configures fees, liquidation params, oracles, modules; withdraws network SSV earnings; rescues stuck ERC20 | `SSVNetwork` owner-gated `update*`, `replaceOracle`, `updateModule`, `withdrawNetworkSSVEarnings`, `rescueERC20` |
| **Cluster owner (staker / validator operator client)** | Deposits ETH collateral, registers/removes validators, withdraws cluster balance, migrates SSV→ETH clusters, reactivates after liquidation | `SSVValidators`, `SSVClusters` |
| **Operator** | Registers/removes operators, declares/executes/reduces fees, withdraws ETH/SSV earnings, manages privacy & whitelist | `SSVOperators`, `SSVOperatorsWhitelist` |
| **Liquidator** | Liquidates under-collateralized ETH or SSV clusters; receives remaining cluster balance | `SSVClusters.liquidate`, `liquidateSSV`; auto-liquidation path in `updateClusterBalance` |
| **SSV staker** | Stakes SSV → mints cSSV; requests unstake; withdraws unlocked SSV; claims ETH protocol revenue | `SSVStaking` |
| **cSSV holder / transferrer** | Holds/transfers cSSV; transfer triggers reward settlement hook | `CSSVToken` → `SSVStaking.onCSSVTransfer` |
| **Oracle** | Proposes/votes on EB Merkle roots until weighted quorum commits | `SSVDAO.commitRoot` |
| **Whitelisting contract admin** | Owns external `ISSVWhitelistingContract` (e.g. `BasicWhitelisting`) controlling who may register validators on private operators | External contracts + `SSVOperatorsWhitelist` |
| **Integrators / bots / SDK / oracle client** | Read views; subscribe to events; drive liquidations & EB updates | `SSVViews` (fallback), events on all modules |
| **Fee recipient (off-chain signal)** | Address emitted for operator fee destination (no on-chain transfer routing) | `SSVNetwork.setFeeRecipientAddress` |

---

## Components (modules / libraries / tokens)

| Component | Path | Kind | Purpose |
|---|---|---|---|
| **SSVNetwork** | `contracts/SSVNetwork.sol` | UUPS proxy + router | Ownable2Step, module routing via `SSVProxy._delegate`, `updateModule`, init |
| **SSVNetworkViews** | `contracts/SSVNetworkViews.sol` | Views proxy | Read-only routing to views implementation |
| **SSVProxy** | `contracts/SSVProxy.sol` | Abstract | Inline-assembly `delegatecall` |
| **SSVOperators** | `contracts/modules/SSVOperators.sol` | Module | Operator lifecycle, fees, earnings withdrawal |
| **SSVOperatorsWhitelist** | `contracts/modules/SSVOperatorsWhitelist.sol` | Module | Bitmap / contract whitelist config |
| **SSVClusters** | `contracts/modules/SSVClusters.sol` | Module | Deposit/withdraw/liquidate/reactivate/migrate/EB update |
| **SSVValidators** | `contracts/modules/SSVValidators.sol` | Module | Register/remove/exit validators |
| **SSVDAO** | `contracts/modules/SSVDAO.sol` | Module | Governance params, oracle root commit, network SSV withdraw |
| **SSVStaking** | `contracts/modules/SSVStaking.sol` | Module | SSV stake/unstake, ETH reward claim, fee sync |
| **SSVViews** | `contracts/modules/SSVViews.sol` | Module | All view implementations |
| **CoreLib** | `contracts/libraries/CoreLib.sol` | Library | ETH `call{value}`, ERC20 transfer, `setModuleContract` |
| **ClusterLib** | `contracts/libraries/ClusterLib.sol` | Library | Cluster balance, liquidation, hash, registration |
| **OperatorLib** | `contracts/libraries/OperatorLib.sol` | Library | Snapshots, operator counters, whitelist checks |
| **ProtocolLib** | `contracts/libraries/ProtocolLib.sol` | Library | Network fee indices, DAO earnings, vUnits |
| **ValidatorLib** | `contracts/libraries/ValidatorLib.sol` | Library | PK registration, operator-id length rules |
| **SSVPackedLib** | `contracts/libraries/SSVPackedLib.sol` | Library | PackedSSV / PackedETH pack/unpack |
| **SSVCoreTypes** | `contracts/libraries/SSVCoreTypes.sol` | Types/constants | Packed types, BPS, EB bounds, precision |
| **SSVReentrancyGuard** / **SSVReentrancyGuardLib** | `contracts/abstract/`, `contracts/libraries/` | Guard | Diamond-storage reentrancy lock |
| **SSVStorage** / **Protocol** / **EB** / **Staking** / **Reentrancy** | `contracts/libraries/storage/` | Diamond storage | All persistent state |
| **SSVToken** | `contracts/token/SSVToken.sol` | ERC20 | Protocol fee token (external mainnet SSV may be used) |
| **CSSVToken** | `contracts/token/CSSVToken.sol` | ERC20 receipt | Mint/burn only by staking; transfer hook settles rewards |
| **BasicWhitelisting** | `contracts/whitelisting/BasicWhitelisting.sol` | Optional whitelist impl | ERC165 + `isWhitelisted` |
| **SSVNetworkSSVStakingUpgrade** | `contracts/upgrades/mainnet/SSVNetworkSSVStakingUpgrade.sol` | Upgrade initializer | `reinitializer(3)` staking params |

### Cross-component boundaries

| Boundary | Mechanism | Notes |
|---|---|---|
| EOA/contract → **SSVNetwork proxy** | External call | All mutating entrypoints |
| **SSVNetwork** → modules | `delegatecall` (`SSVProxy._delegate`) | Shared diamond storage; msg.sender preserved |
| Modules → **CoreLib** | Internal library | ETH/token outflows; reverts on failure |
| Modules → **ClusterLib / OperatorLib / ProtocolLib / ValidatorLib** | Internal library | Accounting, validation; no external CALLs except whitelist |
| **OperatorLib** → external **ISSVWhitelistingContract** | External `isWhitelisted` (view) + ERC165 `supportsInterface` (staticcall via OZ) | On validator registration path |
| **SSVStaking** → **SSV ERC20** | `transfer` / `transferFrom` | Stake in / unstake out |
| **SSVStaking** → **CSSVToken** | `mint` / `burn` / `balanceOf` / `totalSupply` | Receipt token |
| **CSSVToken** → **SSVNetwork (ssvStaking)** | External `onCSSVTransfer` | On user-to-user cSSV transfer |
| **SSVStaking.rescueERC20** → arbitrary ERC20 | `SafeERC20.safeTransfer` | Owner-only; excludes SSV & cSSV |
| **SSVDAO.commitRoot** → **CSSVToken.totalSupply** | External view | Quorum weight freeze |
| Owner → module registry | `CoreLib.setModuleContract` | Hot-swap module addresses |
| Views proxy → **SSVViews** | `delegatecall` / network view passthrough | Read-only |

---

## 1. Callback / external-call surfaces

Columns: **function** | **file** | **callee-source** | **enclosing-modifier** | **reachability-notes**

| function | file | callee-source | enclosing-modifier | reachability-notes |
|---|---|---|---|---|
| `CoreLib.transferBalance` | `contracts/libraries/CoreLib.sol:transferBalance` | `payable(to).call{value: amount}("")` — arbitrary recipient | n/a (library) | Reverts `ETHTransferFailed` on `!success`. Used by all ETH payouts. Recipient can reenter if not guarded upstream. |
| `CoreLib.transferTokenBalance` | `contracts/libraries/CoreLib.sol:transferTokenBalance` | `SSVStorage.token.transfer(to, amount)` — IERC20 SSV | n/a | Reverts `TokenTransferFailed`. ERC20 hooks (if non-standard/malicious token) can reenter when token is controlled. |
| `liquidate` → `_executeLiquidation` | `contracts/modules/SSVClusters.sol:liquidate`, `_executeLiquidation` | `CoreLib.transferBalance(liquidator, balance)` | `nonReentrant` | Public liquidator path; settles operators/DAO first, zeros `cluster.balance`, then ETH to `msg.sender`. |
| `liquidateSSV` | `contracts/modules/SSVClusters.sol:liquidateSSV` | `CoreLib.transferTokenBalance(msg.sender, balanceLiquidatable)` | `nonReentrant` | SSV-cluster liquidation; token to liquidator. |
| `withdraw` | `contracts/modules/SSVClusters.sol:withdraw` | `CoreLib.transferBalance(msg.sender, amount)` | `nonReentrant` | Owner-only cluster withdraw; fee settle + liquidatable check **before** transfer. |
| `migrateClusterToETH` | `contracts/modules/SSVClusters.sol:migrateClusterToETH` | `CoreLib.transferTokenBalance(msg.sender, ssvClusterBalance)` | **none** | Payable; refunds residual SSV after full state migration. No reentrancy guard (state written before transfer). |
| `updateClusterBalance` → auto-liq | `contracts/modules/SSVClusters.sol:updateClusterBalance`, `_liquidateAfterEBUpdateIfNeeded`, `_executeLiquidation` | `CoreLib.transferBalance(liquidator=msg.sender, …)` | `nonReentrant` | Anyone with valid Merkle proof; may liquidate and pay caller. |
| `deposit` | `contracts/modules/SSVClusters.sol:deposit` | ETH in via `msg.value` only (no outflow) | **none** | No external call; credits `cluster.balance`. |
| `reactivate` | `contracts/modules/SSVClusters.sol:reactivate` | ETH in via `msg.value` only | `nonReentrant` | No outflow; reentrancy guard present though no external call. |
| `removeOperator` | `contracts/modules/SSVOperators.sol:removeOperator` | `CoreLib.transferBalance` and/or `transferTokenBalance` | `nonReentrant` | Pays residual ETH + SSV earnings then zeros operator. |
| `withdrawOperatorEarnings` | `contracts/modules/SSVOperators.sol:withdrawOperatorEarnings` → `_withdrawOperatorEarnings` | `CoreLib.transferBalance` | `nonReentrant` | ETH earnings; snapshot update then balance reduce then transfer. |
| `withdrawAllOperatorEarnings` | `contracts/modules/SSVOperators.sol:withdrawAllOperatorEarnings` | `CoreLib.transferBalance` | `nonReentrant` | amount=0 path → full ETH balance. |
| `withdrawAllVersionOperatorEarnings` | `contracts/modules/SSVOperators.sol:withdrawAllVersionOperatorEarnings` | ETH + SSV via CoreLib | `nonReentrant` | Dual-asset payout. |
| `withdrawOperatorEarningsSSV` / `withdrawAllOperatorEarningsSSV` | `contracts/modules/SSVOperators.sol` | `CoreLib.transferTokenBalance` | `nonReentrant` | Legacy SSV earnings. |
| `withdrawNetworkSSVEarnings` | `contracts/modules/SSVDAO.sol:withdrawNetworkSSVEarnings` | `CoreLib.transferTokenBalance(msg.sender, amount)` | `nonReentrant` | Owner-only at proxy (`onlyOwner` on `SSVNetwork`). |
| `stake` | `contracts/modules/SSVStaking.sol:stake` | `token.transferFrom(msg.sender, this, amount)`; `ICSSVToken.mint` | `nonReentrant` | Pull SSV then mint cSSV (mint path skips transfer-hook settle). |
| `requestUnstake` | `contracts/modules/SSVStaking.sol:requestUnstake` | `ICSSVToken.burn` | `nonReentrant` | Burn cSSV; no SSV out yet. |
| `withdrawUnlocked` | `contracts/modules/SSVStaking.sol:withdrawUnlocked` | `token.transfer(msg.sender, amount)` | `nonReentrant` | Direct IERC20 transfer (not CoreLib); pops matured unstake requests first. |
| `claimEthRewards` | `contracts/modules/SSVStaking.sol:claimEthRewards` | `CoreLib.transferBalance(msg.sender, payout)` | `nonReentrant` | Sync fees → settle → debit `stakingEthPoolBalance` & `ethDaoBalance` → ETH out. |
| `rescueERC20` | `contracts/modules/SSVStaking.sol:rescueERC20` | `IERC20(token).safeTransfer(to, amount)` | `nonReentrant` + proxy `onlyOwner` | Arbitrary ERC20 except SSV/cSSV; external token hooks possible. |
| `onCSSVTransfer` | `contracts/modules/SSVStaking.sol:onCSSVTransfer` | No value transfer; may call `ICSSVToken.balanceOf` | none (guarded by `msg.sender == CSSV_ADDRESS`) | Invoked from `CSSVToken._beforeTokenTransfer` during user transfers. |
| `CSSVToken._beforeTokenTransfer` | `contracts/token/CSSVToken.sol:_beforeTokenTransfer` | External call to `ISSVStaking(ssvStaking).onCSSVTransfer` | ERC20 transfer path | Callback into protocol for reward settlement; mint/burn/self-transfer skipped. |
| `CSSVToken.mint` / `burn` | `contracts/token/CSSVToken.sol` | Internal ERC20 mint/burn | `onlySSVStaking` | Only callable by configured staking address (proxy expected). |
| `OperatorLib.updateClusterOperatorsOnRegistration` whitelist | `contracts/libraries/OperatorLib.sol:updateClusterOperatorsOnRegistration` | `ERC165Checker.supportsInterface` (staticcall); `ISSVWhitelistingContract.isWhitelisted(msg.sender, operatorId)` (external view call) | n/a — called from registration | Reachable via `SSVValidators.registerValidator` / `bulkRegisterValidator` → `ClusterLib.updateClusterOnRegistration` when operator is private. |
| `SSVViews.isAddressWhitelistedInWhitelistingContract` / `getWhitelistedOperators` | `contracts/modules/SSVViews.sol` | Same whitelist view / ERC165 | view | Read-only external calls. |
| `SSVOperatorsWhitelist.setOperatorsWhitelistingContract` | `contracts/modules/SSVOperatorsWhitelist.sol` | `OperatorLib.isWhitelistingContract` → ERC165 staticcall | none | Config only; no funds. |
| `SSVDAO.commitRoot` | `contracts/modules/SSVDAO.sol:commitRoot` | `ICSSVToken(CSSV_ADDRESS).totalSupply()` | none | Oracle-only; no value transfer. |
| `SSVNetwork` module entrypoints | `contracts/SSVNetwork.sol` (all `_delegate`) | `delegatecall` to module impl | per-function (`onlyOwner` where noted) | Assembly: reverts bubbling module revert data. |
| `SSVNetwork.fallback` | `contracts/SSVNetwork.sol:fallback` | `delegatecall` → `SSV_VIEWS` | none | Unknown selectors → views module. |
| `SSVNetwork.updateModule` | `contracts/SSVNetwork.sol:updateModule` | `CoreLib.setModuleContract` (extcodesize check only) | `onlyOwner` | No fund transfer. |
| `SSVProxy._delegate` | `contracts/SSVProxy.sol:_delegate` | `delegatecall(implementation, …)` | n/a | Shared by network + views proxies. |

**Not external-call surfaces (for contrast):** `declareOperatorFee`, `executeOperatorFee`, `reduceOperatorFee`, `registerOperator`, `setOperatorsPrivate/Public`, whitelist bitmap setters, pure/view math in libs — storage only.

---

## 2. Balance-delta accounting

Columns: **function** | **file** | **pattern** | **external-call-between?** | **notes**

| function | file | pattern | external-call-between? | notes |
|---|---|---|---|---|
| `ClusterLib.updateBalanceWithEB` | `ClusterLib.sol:updateBalanceWithEB` | Fee settlement: `usage = ((idxOp+idxNet)*vUnits/BPS)*ETH_DEDUCTED_DIGITS`; `cluster.balance = max(0, balance-usage)` | No | Core ETH cluster debit; uses implicit or explicit vUnits. |
| `ClusterLib.updateBalanceSSV` | `ClusterLib.sol:updateBalanceSSV` | SSV: `(indexDelta+networkDelta)*validatorCount` packed unpack; floor at 0 | No | Legacy SSV path. |
| `ClusterLib.updateClusterData` | `ClusterLib.sol:updateClusterData` | Calls `updateBalanceWithEB` then sets `index` / `networkFeeIndex` | No | Used by liquidate/withdraw/remove paths. |
| `ClusterLib.updateClusterOnRegistration` | `ClusterLib.sol:updateClusterOnRegistration` | Operator snapshot update → fee settle on cluster → `sp.updateDAO(true, Δ)` → `validatorCount += Δ` → liquidatable check → store hash | No (except whitelist inside operator update on register) | Called after `cluster.balance += value`. |
| `SSVClusters._applyClusterFeeUpdates` | `SSVClusters.sol:_applyClusterFeeUpdates` | Operator `updateClusterOperators` (ethSnapshot) → compute fees with **old** vUnits → update indexes → debit `cluster.balance` (floor 0) | No | Used in EB update before new vUnits applied. |
| `OperatorLib.updateSnapshotSt` / `updateSnapshot` | `OperatorLib.sol` | ethSnapshot: `index += blockDiff*ethFee`; `balance += (blockDiffFee * effectiveVUnits)/BPS` where `effectiveVUnits = operatorEthVUnits + ethValidatorCount*BPS` | No | Operator ETH earnings accrual (vUnit model). |
| `OperatorLib.updateSnapshotStSSV` / `updateSnapshotSSV` | `OperatorLib.sol` | SSV snapshot: balance += blockDiffFee * validatorCount | No | Legacy operator SSV earnings. |
| `OperatorLib.updateClusterOperators` | `OperatorLib.sol:updateClusterOperators` | Per active op: snapshot update; ±`ethValidatorCount`; accumulate index/fee | No | Used by liquidate, removeValidator, EB fee path. |
| `OperatorLib.updateClusterOperatorsSSV` | `OperatorLib.sol` | SSV validatorCount + snapshot | No | SSV liquidate/remove. |
| `OperatorLib.updateClusterOperatorsOnReactivation` | `OperatorLib.sol` | Restores ethValidatorCount + operatorEthVUnits deviation | No | Used by `reactivate`. |
| `OperatorLib.updateClusterOperatorsMigration` | `OperatorLib.sol` | Dual SSV settle + ETH snapshot bootstrap | No | Used by `migrateClusterToETH`. |
| `ProtocolLib.updateDAO` / `updateDAOSSV` | `ProtocolLib.sol` | `updateDAOEarnings*` first, then ± validatorCount and (ETH) ± baseline vUnits | No | Network revenue base. |
| `ProtocolLib.updateDAOEarnings` | `ProtocolLib.sol:updateDAOEarnings` | `ethDaoBalance = networkTotalEarnings()`; refresh block | No | Accrues ETH network fees into DAO packed balance. |
| `ProtocolLib.updateDAOEarningsSSV` | `ProtocolLib.sol` | Analogous for `daoBalance` (SSV) | No | |
| `ProtocolLib.networkTotalEarnings` | `ProtocolLib.sol` | `ethDaoBalance + (blockDiff * ethNetworkFee * daoTotalEthVUnits)/BPS` | No | View math used by syncFees/claims. |
| `ProtocolLib.updateDAOEthVUnits` | `ProtocolLib.sol:updateDAOEthVUnits` | Settle earnings then ± `daoTotalEthVUnits` | No | EB changes / empty-cluster deviation cleanup. |
| `ProtocolLib.updateNetworkFee` / `updateNetworkFeeSSV` | `ProtocolLib.sol` | Settle DAO earnings → bump fee index to current → set new packed fee | No | Called from SSVDAO setters. |
| `SSVClusters.liquidate` | `SSVClusters.sol:liquidate` | Update ops (↓ validators) → settle cluster → check liquidatable → `_executeLiquidation` | Transfer **after** full state zero | ETH to liquidator last. |
| `SSVClusters._executeLiquidation` | `SSVClusters.sol:_executeLiquidation` | `updateDAO(false)` → deviation cleanup on `daoTotalEthVUnits` / `operatorEthVUnits` → `balance→0`, inactive → store → transfer | Yes: transfer after storage write | CEI-ish for ETH; nonReentrant. |
| `SSVClusters.liquidateSSV` | `SSVClusters.sol:liquidateSSV` | SSV op update → settle → DAOSSV ↓ → zero balance → store → token transfer | Token after state | nonReentrant. |
| `SSVClusters.withdraw` | `SSVClusters.sol:withdraw` | If active: compute burnRate + settle fees → check balance ≥ amount → debit amount → liquidatable check → store → transfer | Transfer after state | nonReentrant. |
| `SSVClusters.deposit` | `SSVClusters.sol:deposit` | `cluster.balance += msg.value` → store | No | No fee settlement on deposit. |
| `SSVClusters.reactivate` | `SSVClusters.sol:reactivate` | Op reactivation accounting → `balance += msg.value` → set active/indexes → liquidatable check → `updateDAO(true)` + deviation → store | No outflow | |
| `SSVClusters.migrateClusterToETH` | `SSVClusters.sol:migrateClusterToETH` | SSV fee settle → capture `ssvClusterBalance` → set ETH balance=`msg.value` → DAO flip SSV→ETH → liquidatable check → ethClusters write / delete clusters → optional deviation → **refund SSV** | SSV transfer after state | Not nonReentrant. |
| `SSVClusters.updateClusterBalance` | `SSVClusters.sol` | Verify root/proof/limits → fee settle with old vUnits → apply new operator/DAO vUnits → EB snapshot → maybe auto-liquidate (transfer) | Transfer only if liquidated | nonReentrant. |
| `SSVValidators._bulkRegisterValidator` | `SSVValidators.sol` | Register PKs → validate cluster → `balance += value` → `updateClusterOnRegistration` → optional `ebSnapshot.vUnits += Δ*BPS` | Whitelist external call during op update | No nonReentrant. |
| `SSVValidators._bulkRemoveValidator` | `SSVValidators.sol` | Delete PKs → if active: op update + cluster fee settle + DAO ↓ → validatorCount ↓ → EB snapshot/deviation cleanup → store | No | Dual VERSION_ETH / VERSION_SSV. |
| `SSVOperators._withdrawOperatorEarnings` | `SSVOperators.sol` | Snapshot update → reduce `ethSnapshot.balance` or `snapshot.balance` → transfer | Transfer after packed balance debit | nonReentrant wrappers. |
| `SSVOperators.removeOperator` | `SSVOperators.sol` | Snapshot both assets → reset state → transfers residual | Transfer after zeroing storage | nonReentrant. |
| `SSVOperators.executeOperatorFee` / `reduceOperatorFee` | `SSVOperators.sol` | `updateSnapshotSt` then set `ethFee` | No | Fee change accrues prior rate first. |
| `SSVDAO.withdrawNetworkSSVEarnings` | `SSVDAO.sol` | Compute `networkTotalEarningsSSV` → debit `daoBalance` → token transfer | Transfer after | nonReentrant + onlyOwner. |
| `SSVStaking._syncFees` | `SSVStaking.sol:_syncFees` | Read `networkTotalEarnings()` → set `sp.ethDaoBalance` & block → if newFees: `accEthPerShare += newFeesWei * 1e18 / totalSupply` → `stakingEthPoolBalance = current` | `totalSupply` external view | Bridges protocol ETH fees into staking accumulator. |
| `SSVStaking._settle` / `_settleWithBalance` | `SSVStaking.sol` | `pending = bal * (accEthPerShare - userIndex) / 1e18`; add to `accrued[user]`; update `userIndex` | No | Called on stake/unstake/claim/transfer hook. |
| `SSVStaking.claimEthRewards` | `SSVStaking.sol:claimEthRewards` | sync → settle → floor payout to ETH precision → check pool & dao ≥ payout → reduce `accrued`, `stakingEthPoolBalance`, `ethDaoBalance` → transfer | Transfer after all debits | Dual debit: pool tracks allocated rewards; dao tracks protocol ETH liability. |
| `SSVStaking.stake` | `SSVStaking.sol:stake` | sync → settle → transferFrom SSV → mint cSSV | External ERC20 between settle and mint | nonReentrant. |
| `SSVStaking.requestUnstake` | `SSVStaking.sol` | sync → settle → push request → burn cSSV | burn after state | Caps `MAX_PENDING_REQUESTS=2000`. |
| `SSVStaking.withdrawUnlocked` | `SSVStaking.sol` | Sum & pop matured requests → transfer SSV | Transfer after request deletion | Does **not** re-sync fees. |
| `SSVStaking.onCSSVTransfer` | `SSVStaking.sol` | sync → settle(from) → settle(to) | Called mid-cSSV-transfer | Ensures rewards don't leak across holders. |
| `CoreLib.transferBalance` / `transferTokenBalance` | `CoreLib.sol` | Pure asset movement; no internal accounting | Is the external call | Accounting always upstream. |

---

## 3. Configurable parameters

Columns: **setter** | **module** | **param** | **domain-guard** | **boundary-0** | **boundary-max** | **notes**

| setter | module | param | domain-guard | boundary-0 | boundary-max | notes |
|---|---|---|---|---|---|---|
| `updateNetworkFee` | `SSVDAO` via owner | `sp.ethNetworkFee` (PackedETH) | `PackedETHLib.pack` → `% ETH_DEDUCTED_DIGITS == 0` else `MaxPrecisionExceeded` | 0 allowed (if divisible) | `type(uint64).max * 1e5` wei effectively | Settles DAO ETH earnings & bumps `ethNetworkFeeIndex` first (`ProtocolLib.updateNetworkFee`). |
| `updateNetworkFeeSSV` | `SSVDAO` | `sp.networkFee` (PackedSSV) | pack with `DEDUCTED_DIGITS=1e7` | 0 if divisible | packed uint64 domain | Settles SSV DAO earnings first. |
| `updateOperatorFeeIncreaseLimit` | `SSVDAO` | `sp.operatorMaxFeeIncrease` | `percentage <= BPS_DENOMINATOR (10000)` | 0 allowed | 10000 (100%) | Used in declare fee max formula. |
| `updateDeclareOperatorFeePeriod` | `SSVDAO` | `sp.declareOperatorFeePeriod` | **none** | 0 allowed | `type(uint64).max` | Seconds until execute window opens. |
| `updateExecuteOperatorFeePeriod` | `SSVDAO` | `sp.executeOperatorFeePeriod` | **none** | 0 allowed | `type(uint64).max` | Duration of execute window. |
| `updateLiquidationThresholdPeriod` | `SSVDAO` | `sp.minimumBlocksBeforeLiquidation` | `blocks >= MINIMAL_LIQUIDATION_THRESHOLD (21480)` | 21480 | `type(uint64).max` | ETH clusters. |
| `updateLiquidationThresholdPeriodSSV` | `SSVDAO` | `sp.minimumBlocksBeforeLiquidationSSV` | same min 21480 | 21480 | `type(uint64).max` | SSV clusters. |
| `updateMinimumLiquidationCollateral` | `SSVDAO` | `sp.minimumLiquidationCollateral` | ETH pack precision | 0 if divisible by 1e5 | packed domain | Absolute ETH floor for liquidatable. |
| `updateMinimumLiquidationCollateralSSV` | `SSVDAO` | `sp.minimumLiquidationCollateralSSV` | SSV pack precision | 0 if divisible by 1e7 | packed domain | |
| `updateMaximumOperatorFee` | `SSVDAO` | `sp.operatorMaxFee` | `maxFee >= unpack(minimumOperatorEthFee)` else `InvalidOperatorFeeRange` | constrained by min fee | packed ETH domain | ETH operator fee cap. |
| `updateMinimumOperatorEthFee` | `SSVDAO` | `sp.minimumOperatorEthFee` | `minFee <= unpack(operatorMaxFee)` | 0 if ≤ max & divisible | ≤ max fee | Floor for non-zero operator fees. |
| `updateUnstakeCooldownDuration` | `SSVDAO` | `s.cooldownDuration` | **none** | 0 allowed | `type(uint64).max` | Unstake unlock delay (seconds). |
| `updateMinBlocksBetweenUpdates` | `SSVDAO` | `seb.minBlocksBetweenUpdates` | **none** | 0 allowed | `type(uint32).max` | Per-cluster EB update rate limit. |
| `updateQuorumBps` | `SSVDAO` | `s.quorumBps` | `quorum != 0 && quorum <= 10000` | 1 | 10000 | Oracle commit threshold. |
| `replaceOracle` | `SSVDAO` | `s.oracles[id]`, `oracleIdOf` | `oracleId ∈ [1, MAX_DELEGATION_SLOTS]` (4); `newOracle != 0`; not same; not already assigned other id | id=1 | id=4 | Owner-only; clears old reverse map. |
| `declareOperatorFee` | `SSVOperators` (operator owner) | `operatorFeeChangeRequests[id]` | fee=0 or ≥ min; ≤ max; not same; cannot raise from pure-zero if also SSV fee zero; increase ≤ maxAllowedFee ceil formula | 0 | `operatorMaxFee` | Timelock: begin=`now+declarePeriod`, end=`begin+executePeriod`. |
| `executeOperatorFee` | `SSVOperators` (operator owner) | `operator.ethFee` | Request exists; not legacy pre-`UPGRADE_TIMESTAMP`; within window; fee still in [min,max] | n/a | n/a | Snapshot then apply; deletes request. |
| `reduceOperatorFee` | `SSVOperators` | `operator.ethFee` | fee=0 or ≥ min; new fee **strictly <** current | 0 | < current | Immediate; cancels pending declare. |
| `cancelDeclaredOperatorFee` | `SSVOperators` | clears request | request must exist | n/a | n/a | |
| `registerOperator` fee arg | `SSVOperators` | initial `ethFee` | same min/max as declare (0 or ≥ min, ≤ max) | 0 | max | Also sets privacy flag. |
| `setOperatorsWhitelists` / `removeOperatorsWhitelists` | `SSVOperatorsWhitelist` | bitmap `addressWhitelistedForOperators` | operator owner checks in OperatorLib | n/a | n/a | |
| `setOperatorsWhitelistingContract` / `remove…` | `SSVOperatorsWhitelist` | `operatorsWhitelist[id]` | must ERC165-support `ISSVWhitelistingContract` | n/a | n/a | Migrates prior EOA whitelist into bitmap. |
| `setOperatorsPrivateUnchecked` / `PublicUnchecked` | `SSVOperators` | `operator.whitelisted` | owner via OperatorLib | n/a | n/a | |
| `updateModule` | `SSVNetwork` owner | `ssvContracts[moduleId]` | `isContract(moduleAddress)` | n/a | n/a | Hot-swaps any `SSVModules` impl. |
| `UUPS upgrade` / `_authorizeUpgrade` | `SSVNetwork` | implementation | `onlyOwner` | n/a | n/a | |
| `initialize` / `initializeSSVStaking` | Network / upgrade | initial protocol & staking params | reinitializer(3) for staking: quorum same as updateQuorumBps | per param | per param | One-time; sets oracles array, cooldown, validatorsPerOperatorLimit (init only). |
| `setFeeRecipientAddress` | `SSVNetwork` | **event only** | none | n/a | n/a | No storage write. |
| `rescueERC20` | `SSVStaking` (owner) | arbitrary token balance | token/to ≠ 0; not SSV/cSSV; amount ≠ 0 | n/a | n/a | Operational recovery, not protocol param. |

### Hardcoded / non-setter bounds (still configurable only by upgrade)

| constant | value | where enforced |
|---|---|---|
| `MINIMAL_LIQUIDATION_THRESHOLD` | 21480 blocks | SSVDAO liquidation period setters |
| `MINIMAL_STAKING_AMOUNT` | 1e9 | `SSVStaking.stake` |
| `MAX_PENDING_REQUESTS` | 2000 | `requestUnstake` |
| `MAX_DELEGATION_SLOTS` | 4 | oracle registry |
| `DEFAULT_OPERATOR_ETH_FEE` | 1_778_800_000 wei | `OperatorLib.ensureETHDefaults` for migrated ops |
| `DEFAULT_EB_PER_VALIDATOR` / `MAX_EB_PER_VALIDATOR` | 32 / 2048 ETH | `SSVClusters._verifyEBLimits` |
| `BPS_DENOMINATOR` | 10000 | fees, quorum, vUnits |
| `ETH_DEDUCTED_DIGITS` / `DEDUCTED_DIGITS` | 1e5 / 1e7 | packing |
| `ValidatorLib` operator count | 4–13, length % 3 == 1 | registration |
| `validatorsPerOperatorLimit` | set at initialize only | no DAO setter in v2 modules |
| `operatorMaxFeeSSV` (storage field) | legacy field | no active v2 setter observed |

---

## 4. Cross-module interface map

Columns: **callee** | **callers (modules)** | **error-handling pattern per caller**

| callee | callers (modules) | error-handling pattern per caller |
|---|---|---|
| **`CoreLib.transferBalance`** | `SSVClusters` (`withdraw`, `_executeLiquidation`); `SSVOperators` (`_transferOperatorBalanceUnsafe`); `SSVStaking` (`claimEthRewards`) | All: bubble `ETHTransferFailed` via CoreLib revert; callers wrap with `nonReentrant` so failed/reentrant call reverts whole tx. |
| **`CoreLib.transferTokenBalance`** | `SSVClusters` (`liquidateSSV`, `migrateClusterToETH`); `SSVOperators` (`_transferOperatorTokenBalanceUnsafe`); `SSVDAO` (`withdrawNetworkSSVEarnings`) | Bubble `TokenTransferFailed`; liquidate/withdraw paths nonReentrant; **migrateClusterToETH not nonReentrant**. |
| **`CoreLib.setModuleContract`** | `SSVNetwork.updateModule` only | Revert `TargetModuleDoesNotExistWithData` if not contract; owner-gated. |
| **`CoreLib.getVersion`** | `SSVNetwork.getVersion`; `SSVViews.getVersion` | Pure string `"v2.0.0"`. |
| **`ClusterLib.*`** | `SSVClusters` (all cluster ops); `SSVValidators` (register/remove); `SSVViews` (balance/liquidatable/burn rate) | Reverts: `ClusterDoesNotExist`, `IncorrectClusterState`, `IncorrectClusterVersion`, `ClusterIsLiquidated`, `InsufficientBalance`, etc. Views return booleans/values after validation. |
| **`OperatorLib.updateSnapshot*` / `updateClusterOperators*`** | `SSVClusters`, `SSVValidators` (via ClusterLib), `SSVOperators` | Reverts: `OperatorDoesNotExist`, `ExceedValidatorLimitWithData`, `UnsortedOperatorsList`, `OperatorsListNotUnique`, `CallerNotWhitelistedWithData` (registration). Callers typically do not try/catch — full revert. |
| **`OperatorLib.checkOwner` / privacy / whitelist helpers** | `SSVOperators`, `SSVOperatorsWhitelist` | `CallerNotOwnerWithData`, `OperatorDoesNotExist`, `InvalidWhitelistingContract`. |
| **`OperatorLib.isWhitelistingContract` + `isWhitelisted`** | `OperatorLib` (registration); `SSVOperatorsWhitelist`; `SSVViews` | Failed whitelist → `CallerNotWhitelistedWithData`; views return false on invalid contract. ERC165/staticcall failure treated as not a whitelist contract. |
| **`ProtocolLib.updateDAO*` / `updateNetworkFee*` / indices / earnings** | `SSVClusters`, `SSVValidators` (via ClusterLib), `SSVDAO`, `SSVStaking._syncFees` | `MaxValueExceeded` on validator count overflow; pack errors on fee set; arithmetic reverts on underflow (Solidity 0.8). |
| **`ValidatorLib.*`** | `SSVValidators` only | `InvalidOperatorIdsLength`, `InvalidPublicKeyLength`, `ValidatorAlreadyRegistered`, incorrect state on remove/exit. |
| **`SSVPackedLib.pack/unpack`** | Across operators, DAO, staking, clusters, views | `MaxPrecisionExceeded` on non-divisible values; `_safeUint64` → `SafeCastOverflow`. |
| **`SSVStorage` / Protocol / EB / Staking / Reentrancy load()** | All modules + libs | Pure assembly slot; no errors. |
| **`ICSSVToken.mint/burn/balanceOf/totalSupply`** | `SSVStaking`; `SSVDAO.commitRoot` (totalSupply); `SSVViews` | Mint/burn onlySSVStaking on token; staking reverts custom errors (`StakeTooLow`, etc.). Token reverts `NotSSVStaking` if wrong caller. |
| **`IERC20.transfer/transferFrom` (SSV)** | `SSVStaking.stake`, `withdrawUnlocked`; CoreLib token path | Explicit `if (!success) revert TokenTransferFailed` on stake/withdrawUnlocked; CoreLib same. |
| **`IERC20.safeTransfer` (rescue)** | `SSVStaking.rescueERC20` | OZ SafeERC20 reverts on failure. |
| **`MerkleProof.verify`** | `SSVClusters._verifyMerkleProof` | Revert `InvalidProof`. |
| **`SSVProxy._delegate` → module contracts** | `SSVNetwork` (all routed entrypoints); `SSVNetworkViews` | Assembly: on failure `revert(0, returndatasize())` — preserves module custom errors. |
| **Module targets by id** | Proxy selectors | `SSV_OPERATORS`, `SSV_OPERATORS_WHITELIST`, `SSV_CLUSTERS`, `SSV_VALIDATORS`, `SSV_DAO`, `SSV_STAKING`, `SSV_VIEWS` (fallback). Missing module → delegatecall to address(0) fails. |
| **`CSSVToken` → `onCSSVTransfer`** | Token transfer hook → staking module (via proxy) | `NotCSSV` if caller ≠ CSSV_ADDRESS; sync/settle then continue transfer. |
| **`SSVReentrancyGuard.nonReentrant`** | Clusters (select), Operators (select), DAO withdraw, Staking (all mutators w/ funds) | Status slot reverts on reentry (`SSVReentrancyGuardLib`). |

### Proxy routing summary (`SSVNetwork.sol`)

| Module id | Representative callees |
|---|---|
| `SSV_OPERATORS` | register/remove operator, fee declare/execute/reduce/cancel, privacy, all operator withdrawals |
| `SSV_OPERATORS_WHITELIST` | set/remove whitelists & whitelisting contracts |
| `SSV_CLUSTERS` | liquidate(SSV), reactivate, deposit, withdraw, updateClusterBalance, migrateClusterToETH |
| `SSV_VALIDATORS` | register/remove/exit (bulk) validators |
| `SSV_DAO` | all `update*`, `replaceOracle`, `commitRoot`, `withdrawNetworkSSVEarnings` |
| `SSV_STAKING` | syncFees, stake, requestUnstake, withdrawUnlocked, claimEthRewards, rescueERC20, onCSSVTransfer |
| `SSV_VIEWS` | fallback + dedicated views proxy |

Access control layering: **owner checks on proxy** (`onlyOwner`) before delegatecall for DAO param updates and rescue; **module-internal** checks for operator owner, oracle id, cSSV sender, cluster owner (via hashed state).

---

## Appendix — Production file inventory (enumerated)

| Area | Paths |
|---|---|
| Entry | `/workspace/contracts/SSVNetwork.sol`, `SSVNetworkViews.sol`, `SSVProxy.sol` |
| Modules | `/workspace/contracts/modules/SSV{Clusters,DAO,Operators,OperatorsWhitelist,Staking,Validators,Views}.sol` |
| Libraries | `/workspace/contracts/libraries/{Core,Cluster,Operator,Protocol,Validator,SSVPacked,SSVCoreTypes,SSVReentrancyGuard}Lib.sol` + `storage/*` |
| Tokens | `/workspace/contracts/token/{SSVToken,CSSVToken}.sol` |
| Whitelist | `/workspace/contracts/whitelisting/BasicWhitelisting.sol` |
| Abstract | `/workspace/contracts/abstract/SSVReentrancyGuard.sol` |
| Upgrade | `/workspace/contracts/upgrades/mainnet/SSVNetworkSSVStakingUpgrade.sol` |
| Interfaces | `/workspace/contracts/interfaces/**` (ABI surface; logic in modules) |

*No requirements authored in this document — enumeration only.*
