# Signal manual review checklist

Total signals: 233

Rules: 17

**Review date:** 2026-07-10  
**Method:** Manual source read of every listed production location under `contracts/` (interfaces classified OUT_OF_SCOPE for mutation rules; deprecated noted).  
**Dispositions:** `TP_BUG` | `TP_OBLIGATION` | `FP_SAFE` | `OUT_OF_SCOPE` | `NEEDS_HUMAN`

**Legend (short):**
- **TP_BUG** — live security/accounting defect candidate
- **TP_OBLIGATION** — real need for Proof obligation evidence / known residual; not a new unprivileged exploit
- **FP_SAFE** — intentional/safe pattern after review
- **OUT_OF_SCOPE** — interface-only, deprecated, or admin/deploy surface noise for Immunefi hunting
- **NEEDS_HUMAN** — could not decide

---

## solidity.unsafe-narrow-cast-reviewed (56)
Obligations: ['boundary', 'overflow_safety', 'unsafe_narrow_cast_reviewed']
Message: Narrow integer cast can truncate or change range; require SafeCast-style preconditions and boundary evidence.

**Batch rationale:** Protocol packs fees/indices into `uint64`/`uint32` (`PackedETH`/`PackedSSV`, snapshot blocks). Solidity 0.8 checked arithmetic reverts on over/underflow of arithmetic ops; explicit `_safeUint64` / `PackingLib._pack` bounds used on critical fee deltas. Domain: block.number→uint32 safe for centuries; EB/vUnits bounded by MAX_EB and validator limits. No new truncation→fund-theft path found.

- [x] `contracts/libraries/ClusterLib.sol:26` — FP_SAFE: SSV networkFee units; 0.8 checked mul of index delta × validatorCount into PackedSSV
- [x] `contracts/libraries/ClusterLib.sol:293` — FP_SAFE: `uint64(validatorCount)*BPS_DENOMINATOR`; max fits uint64 under protocol validator caps
- [x] `contracts/libraries/ClusterLib.sol:370` — FP_SAFE: ceiling `ebToVUnits`; EB uint32 input, intentional ceil
- [x] `contracts/libraries/ClusterLib.sol:379` — FP_SAFE: floor `vUnitsToEB` to uint32; intentional reverse conversion
- [x] `contracts/libraries/CoreLib.sol:90` — FP_SAFE: `uint8(moduleId)` only for error data; enum range
- [x] `contracts/libraries/OperatorLib.sol:28` — FP_SAFE: `uint32(block.number)` snapshot packing; domain-bounded design
- [x] `contracts/libraries/OperatorLib.sol:32` — FP_SAFE: same snapshot block stamp
- [x] `contracts/libraries/OperatorLib.sol:40` — FP_SAFE: SSV storage snapshot block cast
- [x] `contracts/libraries/OperatorLib.sol:44` — FP_SAFE: same
- [x] `contracts/libraries/OperatorLib.sol:57` — FP_SAFE: ETH snapshot `currentBlock = uint32(block.number)`
- [x] `contracts/libraries/OperatorLib.sol:64` — FP_SAFE: `uint64(ethValidatorCount)*BPS` baseline vUnits
- [x] `contracts/libraries/OperatorLib.sol:68` — FP_SAFE: `_safeUint64(delta)` after uint128 floor-div
- [x] `contracts/libraries/OperatorLib.sol:68` — FP_SAFE: duplicate hit on same `_safeUint64` wrap (bounds-checked)
- [x] `contracts/libraries/OperatorLib.sol:84` — FP_SAFE: memory-path ETH snapshot block cast
- [x] `contracts/libraries/OperatorLib.sol:89` — FP_SAFE: effectiveVUnits baseline cast
- [x] `contracts/libraries/OperatorLib.sol:93` — FP_SAFE: `_safeUint64` on earnings delta
- [x] `contracts/libraries/OperatorLib.sol:93` — FP_SAFE: duplicate same line
- [x] `contracts/libraries/OperatorLib.sol:124` — FP_SAFE: ensureETHDefaults block stamp
- [x] `contracts/libraries/OperatorLib.sol:284` — FP_SAFE: reactivation path currentBlock uint32
- [x] `contracts/libraries/OperatorLib.sol:300` — FP_SAFE: effectiveVUnits from ethValidatorCount
- [x] `contracts/libraries/OperatorLib.sol:302` — FP_SAFE: baseline-only path same cast
- [x] `contracts/libraries/OperatorLib.sol:306` — FP_SAFE: `_safeUint64` earnings delta
- [x] `contracts/libraries/OperatorLib.sol:306` — FP_SAFE: duplicate same line
- [x] `contracts/libraries/ProtocolLib.sol:44` — FP_SAFE: `uint32(block.number)` fee-index settle
- [x] `contracts/libraries/ProtocolLib.sol:57` — FP_SAFE: SSV fee-index block stamp
- [x] `contracts/libraries/ProtocolLib.sol:67` — FP_SAFE: DAO earnings block stamp
- [x] `contracts/libraries/ProtocolLib.sol:76` — FP_SAFE: SSV DAO block stamp
- [x] `contracts/libraries/ProtocolLib.sol:86` — FP_SAFE: `uint64(block.number)-ethDaoIndexBlockNumber` (uint32 stored, promoted safely)
- [x] `contracts/libraries/ProtocolLib.sol:98` — FP_SAFE: SSV total earnings block delta cast pattern
- [x] `contracts/libraries/ProtocolLib.sol:109` — FP_SAFE: `uint64(deltaValidatorCount)*BPS` DAO vUnits
- [x] `contracts/libraries/SSVCoreTypes.sol:28` — FP_SAFE: `_safeUint64` with explicit `SafeCastOverflow` guard
- [x] `contracts/libraries/SSVPackedLib.sol:13` — FP_SAFE: `uint64(value/scale)` after MaxValueExceeded + MaxPrecisionExceeded
- [x] `contracts/modules/SSVClusters.sol:143` — FP_SAFE: baselineVUnits from validatorCount
- [x] `contracts/modules/SSVClusters.sol:223` — FP_SAFE: `uint64(block.number)` live operator index accrual on withdraw
- [x] `contracts/modules/SSVClusters.sol:311` — FP_SAFE: baseline for migration deviation
- [x] `contracts/modules/SSVClusters.sol:392` — FP_SAFE: first-EB baseline storedVUnits
- [x] `contracts/modules/SSVClusters.sol:519` — FP_SAFE: lastUpdateBlock = uint64(block.number)
- [x] `contracts/modules/SSVClusters.sol:573` — FP_SAFE: baselineVUnits on liquidation cleanup
- [x] `contracts/modules/SSVDAO.sol:63` — FP_SAFE: daoIndexBlockNumber stamp after SSV earnings withdraw
- [x] `contracts/modules/SSVOperators.sol:51` — FP_SAFE: operator id from Counters → uint64 (monotonic, far below max)
- [x] `contracts/modules/SSVOperators.sol:58` — FP_SAFE: ethSnapshot.block on register
- [x] `contracts/modules/SSVOperators.sol:137` — FP_SAFE: `uint64(block.timestamp)+period` fee window (timestamps ≪ 2^64)
- [x] `contracts/modules/SSVOperators.sol:138` — FP_SAFE: approvalEndTime same pattern
- [x] `contracts/modules/SSVStaking.sol:87` — FP_SAFE: unlockTime uint64(timestamp+cooldown)
- [x] `contracts/modules/SSVStaking.sol:188` — FP_SAFE: ethDaoIndexBlockNumber on fee sync
- [x] `contracts/modules/SSVStaking.sol:202` — FP_SAFE: `uint128((newFeesWei*PRECISION)/totalStaked)` floor into acc; 0.8 reverts if product overflows
- [x] `contracts/modules/SSVValidators.sol:130` — FP_SAFE: `uint32(validatorsLength)` for registration delta
- [x] `contracts/modules/SSVValidators.sol:140` — FP_SAFE: vUnits += validatorsLength * BPS baseline
- [x] `contracts/modules/SSVValidators.sol:206` — FP_SAFE: remove path baseline delta (same domain as register)
- [x] `contracts/modules/SSVViews.sol:151` — FP_SAFE: bitmap reconstruct `uint64(blockPointer+bit)` operatorId
- [x] `contracts/modules/SSVViews.sol:240` — FP_SAFE: view live index uses uint64(block.number)
- [x] `contracts/modules/SSVViews.sol:278` — FP_SAFE: SSV view path same
- [x] `contracts/modules/SSVViews.sol:335` — FP_SAFE: implicit vUnits baseline in getBurnRate
- [x] `contracts/modules/SSVViews.sol:363` — FP_SAFE: view-only `uint64(burnRate)` into PackedSSV wrap; misreport only if astronomical validators (not fund path)
- [x] `contracts/modules/SSVViews.sol:403` — FP_SAFE: getBalance live index cast
- [x] `contracts/modules/SSVViews.sol:428` — FP_SAFE: getBalanceSSV live index cast

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=56, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.access-control-state-mutation (44)
Obligations: ['access_control_state_mutation']
Message: Solidity sensitive state mutation requires explicit access-control requirement and negative evidence.

**Batch rationale:** Proxy routes: owner-only DAO/module upgrades use `onlyOwner` at `SSVNetwork`; operator-owner checks in modules via `checkOwner()`; cSSV mint/burn `onlySSVStaking`; staking hook `msg.sender == CSSV_ADDRESS`. Interface declarations carry no code. No missing ACL found that yields unprivileged state mutation.

- [x] `contracts/SSVNetwork.sol:98` — FP_SAFE: `_authorizeUpgrade` onlyOwner (UUPS)
- [x] `contracts/SSVNetwork.sol:124` — FP_SAFE: whitelist set → module; operator.checkOwner in OperatorLib
- [x] `contracts/SSVNetwork.sol:138` — FP_SAFE: setOperatorsWhitelistingContract → module owner checks
- [x] `contracts/SSVNetwork.sol:145` — FP_SAFE: setOperatorsPrivateUnchecked → updatePrivacyStatus + checkOwner
- [x] `contracts/SSVNetwork.sol:149` — FP_SAFE: setOperatorsPublicUnchecked → same
- [x] `contracts/SSVNetwork.sol:197` — FP_SAFE: setFeeRecipientAddress emits only for msg.sender (no storage mutation)
- [x] `contracts/SSVNetwork.sol:225` — FP_SAFE: rescueERC20 onlyOwner at proxy
- [x] `contracts/SSVNetwork.sol:336` — FP_SAFE: updateNetworkFee onlyOwner
- [x] `contracts/SSVNetwork.sol:340` — FP_SAFE: updateNetworkFeeSSV onlyOwner
- [x] `contracts/SSVNetwork.sol:344` — FP_SAFE: withdrawNetworkSSVEarnings onlyOwner
- [x] `contracts/SSVNetwork.sol:348` — FP_SAFE: updateOperatorFeeIncreaseLimit onlyOwner
- [x] `contracts/SSVNetwork.sol:352` — FP_SAFE: updateDeclareOperatorFeePeriod onlyOwner
- [x] `contracts/SSVNetwork.sol:356` — FP_SAFE: updateExecuteOperatorFeePeriod onlyOwner
- [x] `contracts/SSVNetwork.sol:360` — FP_SAFE: updateLiquidationThresholdPeriod onlyOwner
- [x] `contracts/SSVNetwork.sol:364` — FP_SAFE: updateLiquidationThresholdPeriodSSV onlyOwner
- [x] `contracts/SSVNetwork.sol:368` — FP_SAFE: updateMinimumLiquidationCollateral onlyOwner
- [x] `contracts/SSVNetwork.sol:372` — FP_SAFE: updateMinimumLiquidationCollateralSSV onlyOwner
- [x] `contracts/SSVNetwork.sol:376` — FP_SAFE: updateMaximumOperatorFee onlyOwner
- [x] `contracts/SSVNetwork.sol:380` — FP_SAFE: updateMinimumOperatorEthFee onlyOwner
- [x] `contracts/SSVNetwork.sol:388` — FP_SAFE: updateUnstakeCooldownDuration onlyOwner
- [x] `contracts/SSVNetwork.sol:392` — FP_SAFE: updateMinBlocksBetweenUpdates onlyOwner
- [x] `contracts/SSVNetwork.sol:396` — FP_SAFE: replaceOracle onlyOwner
- [x] `contracts/SSVNetwork.sol:400` — FP_SAFE: updateQuorumBps onlyOwner
- [x] `contracts/SSVNetwork.sol:411` — FP_SAFE: updateModule onlyOwner → setModuleContract
- [x] `contracts/SSVNetworkViews.sol:23` — FP_SAFE: Views UUPS _authorizeUpgrade onlyOwner
- [x] `contracts/interfaces/ICSSVToken.sol:16` — OUT_OF_SCOPE: interface mint declaration
- [x] `contracts/interfaces/ICSSVToken.sol:23` — OUT_OF_SCOPE: interface burn declaration
- [x] `contracts/interfaces/ISSVNetwork.sol:78` — OUT_OF_SCOPE: interface setFeeRecipientAddress
- [x] `contracts/interfaces/ISSVOperators.sol:196` — OUT_OF_SCOPE: interface setOperatorsPrivateUnchecked
- [x] `contracts/interfaces/ISSVOperators.sol:202` — OUT_OF_SCOPE: interface setOperatorsPublicUnchecked
- [x] `contracts/interfaces/ISSVOperatorsWhitelist.sol:41` — OUT_OF_SCOPE: interface setOperatorsWhitelists
- [x] `contracts/interfaces/ISSVOperatorsWhitelist.sol:61` — OUT_OF_SCOPE: interface setOperatorsWhitelistingContract
- [x] `contracts/libraries/CoreLib.sol:89` — FP_SAFE: setModuleContract only via onlyOwner updateModule
- [x] `contracts/modules/SSVOperators.sol:221` — FP_SAFE: setOperatorsPrivateUnchecked; checkOwner per id
- [x] `contracts/modules/SSVOperators.sol:229` — FP_SAFE: setOperatorsPublicUnchecked; checkOwner per id
- [x] `contracts/modules/SSVOperatorsWhitelist.sol:15` — FP_SAFE: setOperatorsWhitelists; owner checks in lib
- [x] `contracts/modules/SSVOperatorsWhitelist.sol:37` — FP_SAFE: setOperatorsWhitelistingContract; checkOwner loop
- [x] `contracts/token/CSSVToken.sol:33` — FP_SAFE: mint onlySSVStaking
- [x] `contracts/token/CSSVToken.sol:37` — FP_SAFE: burn onlySSVStaking
- [x] `contracts/token/SSVToken.sol:21` — FP_SAFE: mint onlyOwner (legacy token)
- [x] `contracts/token/SSVToken.sol:21` — FP_SAFE: duplicate hit same onlyOwner mint
- [x] `contracts/upgrades/mainnet/SSVNetworkSSVStakingUpgrade.sol:16` — FP_SAFE: initializeSSVStaking onlyOwner reinitializer(3)
- [x] `contracts/whitelisting/BasicWhitelisting.sol:14` — FP_SAFE: addWhitelistedAddress onlyOwner
- [x] `contracts/whitelisting/BasicWhitelisting.sol:19` — FP_SAFE: removeWhitelistedAddress onlyOwner

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=37, OUT_OF_SCOPE=7, NEEDS_HUMAN=0

---

## solidity.block-dependence (38)
Obligations: ['block_dependence_audited']
Message: Solidity block-environment dependence requires audit of timing/randomness/fairness assumptions.

**Batch rationale:** Fee indices, operator snapshots, cooldowns, and fee-declaration windows intentionally use `block.number` / `block.timestamp`. Not used for randomness. Fee-execute window + `UPGRADE_TIMESTAMP` maps known residual **SEC-SSV-01**.

- [x] `contracts/libraries/OperatorLib.sol:28` — FP_SAFE: SSV fee accrual vs block.number
- [x] `contracts/libraries/OperatorLib.sol:32` — FP_SAFE: stamp snapshot.block
- [x] `contracts/libraries/OperatorLib.sol:40` — FP_SAFE: storage SSV snapshot accrual
- [x] `contracts/libraries/OperatorLib.sol:44` — FP_SAFE: stamp
- [x] `contracts/libraries/OperatorLib.sol:57` — FP_SAFE: ETH snapshot accrual
- [x] `contracts/libraries/OperatorLib.sol:84` — FP_SAFE: memory ETH snapshot accrual
- [x] `contracts/libraries/OperatorLib.sol:124` — FP_SAFE: ensureETHDefaults first ETH block
- [x] `contracts/libraries/OperatorLib.sol:129` — FP_SAFE: emit OperatorFeeExecuted with block.number (event only)
- [x] `contracts/libraries/OperatorLib.sol:284` — FP_SAFE: reactivation operator settle
- [x] `contracts/libraries/ProtocolLib.sol:23` — FP_SAFE: ethNetworkFeeIndex time-weighted
- [x] `contracts/libraries/ProtocolLib.sol:32` — FP_SAFE: SSV networkFeeIndex time-weighted
- [x] `contracts/libraries/ProtocolLib.sol:44` — FP_SAFE: updateNetworkFee settle block
- [x] `contracts/libraries/ProtocolLib.sol:57` — FP_SAFE: updateNetworkFeeSSV settle block
- [x] `contracts/libraries/ProtocolLib.sol:67` — FP_SAFE: updateDAOEarnings block
- [x] `contracts/libraries/ProtocolLib.sol:76` — FP_SAFE: updateDAOEarningsSSV block
- [x] `contracts/libraries/ProtocolLib.sol:86` — FP_SAFE: networkTotalEarnings block delta
- [x] `contracts/libraries/ProtocolLib.sol:98` — FP_SAFE: networkTotalEarningsSSV block delta
- [x] `contracts/modules/SSVClusters.sol:223` — FP_SAFE: withdraw live burn/index
- [x] `contracts/modules/SSVClusters.sol:429` — FP_SAFE: minBlocksBetweenUpdates rate limit (not randomness)
- [x] `contracts/modules/SSVClusters.sol:519` — FP_SAFE: lastUpdateBlock stamp
- [x] `contracts/modules/SSVDAO.sol:63` — FP_SAFE: post-withdraw DAO index block
- [x] `contracts/modules/SSVDAO.sol:181` — FP_SAFE: commitRoot rejects future blockNum > block.number
- [x] `contracts/modules/SSVOperators.sol:58` — FP_SAFE: register operator ethSnapshot.block
- [x] `contracts/modules/SSVOperators.sol:137` — TP_OBLIGATION: fee declare beginTime uses block.timestamp — **SEC-SSV-01** (pre-upgrade request window)
- [x] `contracts/modules/SSVOperators.sol:138` — TP_OBLIGATION: fee declare endTime — **SEC-SSV-01** related
- [x] `contracts/modules/SSVOperators.sol:140` — TP_OBLIGATION: OperatorFeeDeclared emits block.number — context for fee timeline / **SEC-SSV-01**
- [x] `contracts/modules/SSVOperators.sol:159` — TP_OBLIGATION: executeOperatorFee time window check — **SEC-SSV-01** execute path
- [x] `contracts/modules/SSVOperators.sol:159` — TP_OBLIGATION: duplicate hit same approval window check
- [x] `contracts/modules/SSVOperators.sol:174` — TP_OBLIGATION: OperatorFeeExecuted event at execute — **SEC-SSV-01** surface
- [x] `contracts/modules/SSVOperators.sol:215` — FP_SAFE: reduceOperatorFee event block.number
- [x] `contracts/modules/SSVStaking.sol:87` — FP_SAFE: unstake cooldown unlockTime = timestamp + duration
- [x] `contracts/modules/SSVStaking.sol:188` — FP_SAFE: syncFees DAO block stamp
- [x] `contracts/modules/SSVStaking.sol:236` — FP_SAFE: unlockTime <= block.timestamp for withdraw
- [x] `contracts/modules/SSVViews.sol:240` — FP_SAFE: view liquidatable live index
- [x] `contracts/modules/SSVViews.sol:278` — FP_SAFE: view SSV liquidatable
- [x] `contracts/modules/SSVViews.sol:403` — FP_SAFE: view getBalance
- [x] `contracts/modules/SSVViews.sol:428` — FP_SAFE: view getBalanceSSV
- [x] `contracts/upgrades/mainnet/SSVNetworkSSVStakingUpgrade.sol:27` — FP_SAFE: emit upgrade block.number (event)

**Rule summary:** TP_BUG=0, TP_OBLIGATION=6, FP_SAFE=32, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.fixed-point-split-rounding (17)
Obligations: ['fixed_point_rounding_reviewed']
Message: Fixed-point split or residual arithmetic can move dust between protocol paths; require rounding and dust evidence.

**Batch rationale:** Floor division by BPS_DENOMINATOR and PRECISION is intentional; residual dust stays in cluster/DAO/accrued. Empty-cSSV fee sync is known **SEC-SSV-02** (Low). EB dual schedule residual **SEC-SSV-03** is not introduced by these floor sites alone but shares obligation theme.

- [x] `contracts/libraries/ClusterLib.sol:81` — FP_SAFE: liquidatable threshold floor-div BPS
- [x] `contracts/libraries/ClusterLib.sol:109` — FP_SAFE: same with provided vUnits
- [x] `contracts/libraries/ClusterLib.sol:317` — FP_SAFE: updateBalanceWithEB network fee units floor
- [x] `contracts/libraries/ClusterLib.sol:318` — FP_SAFE: operator usage units floor
- [x] `contracts/libraries/ClusterLib.sol:379` — FP_SAFE: vUnitsToEB floor (display/conversion)
- [x] `contracts/libraries/OperatorLib.sol:68` — FP_SAFE: operator ETH earnings floor-div BPS
- [x] `contracts/libraries/OperatorLib.sol:93` — FP_SAFE: memory-path same
- [x] `contracts/libraries/OperatorLib.sol:306` — FP_SAFE: reactivation earnings floor
- [x] `contracts/libraries/ProtocolLib.sol:88` — FP_SAFE: DAO network earnings floor-div BPS
- [x] `contracts/modules/SSVClusters.sol:478` — FP_SAFE: _applyClusterFeeUpdates networkFeeUnits floor
- [x] `contracts/modules/SSVClusters.sol:479` — FP_SAFE: operatorFeeUnits floor
- [x] `contracts/modules/SSVDAO.sol:207` — FP_SAFE: quorum threshold `(totalStaked*quorumBps)/BPS` floor
- [x] `contracts/modules/SSVStaking.sol:202` — TP_OBLIGATION: accEthPerShare floor; when totalStaked==0 fees not attributed — **SEC-SSV-02**
- [x] `contracts/modules/SSVStaking.sol:220` — FP_SAFE: pending reward floor PRECISION (user residual in accrued)
- [x] `contracts/modules/SSVViews.sol:338` — FP_SAFE: getBurnRate floor BPS (view)
- [x] `contracts/modules/SSVViews.sol:644` — FP_SAFE: previewClaimableEth pending floor
- [x] `contracts/modules/SSVViews.sol:699` — FP_SAFE: _previewAccEthPerShare floor matches sync

**Rule summary:** TP_BUG=0, TP_OBLIGATION=1, FP_SAFE=16, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.init-sanity-surface (14)
Obligations: ['deployment_init_sanity_complete', 'invariant_preservation']
Message: Deployment/init/check path consumes or validates external configuration; require complete deployment sanity evidence.

- [x] `contracts/SSVNetwork.sol:43` — TP_OBLIGATION: initialize consumes modules/token/params; need deploy checklist evidence
- [x] `contracts/SSVNetwork.sol:63` — TP_OBLIGATION: __SSVNetwork_init_unchained writes protocol/staking init params
- [x] `contracts/SSVNetwork.sol:145` — FP_SAFE: not init; operator privacy route (mis-tagged); owner-gated in module
- [x] `contracts/SSVNetwork.sol:149` — FP_SAFE: not init; public privacy route; owner-gated
- [x] `contracts/SSVNetworkViews.sol:30` — TP_OBLIGATION: Views initialize(ssvNetwork_); need deploy evidence
- [x] `contracts/interfaces/ISSVNetwork.sol:59` — OUT_OF_SCOPE: interface initialize
- [x] `contracts/interfaces/ISSVOperators.sol:196` — OUT_OF_SCOPE: interface (not init)
- [x] `contracts/interfaces/ISSVOperators.sol:202` — OUT_OF_SCOPE: interface (not init)
- [x] `contracts/libraries/OperatorLib.sol:111` — FP_SAFE: checkOwner validation helper
- [x] `contracts/libraries/OperatorLib.sol:545` — FP_SAFE: checkZeroAddress
- [x] `contracts/libraries/OperatorLib.sol:554` — FP_SAFE: checkOperatorsLength
- [x] `contracts/modules/SSVOperators.sol:221` — FP_SAFE: privacy status (operator owner), not deployment init
- [x] `contracts/modules/SSVOperators.sol:229` — FP_SAFE: same public path
- [x] `contracts/upgrades/mainnet/SSVNetworkSSVStakingUpgrade.sol:12` — TP_OBLIGATION: reinitializer(3) staking params; deploy/upgrade script evidence

**Rule summary:** TP_BUG=0, TP_OBLIGATION=4, FP_SAFE=7, OUT_OF_SCOPE=3, NEEDS_HUMAN=0

---

## solidity.solc-floating-pragma (11)
Obligations: ['solc_version_pinned']
Message: Solidity floating compiler pragma requires a pinned compiler version or explicit release rationale.

**Batch rationale:** Interfaces use `^0.8.20`; implementations pin `0.8.24`. hardhat.config.ts pins 0.8.4 / 0.8.18 / 0.8.24. Suppressible with build-pin evidence.

- [x] `contracts/interfaces/ICSSVToken.sol:2` — TP_OBLIGATION: floating `^0.8.20`; build pins 0.8.24
- [x] `contracts/interfaces/ISSVClusters.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/ISSVDAO.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/ISSVNetwork.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/ISSVNetworkCore.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/ISSVOperators.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/ISSVOperatorsWhitelist.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/ISSVStaking.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/ISSVValidators.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/ISSVViews.sol:2` — TP_OBLIGATION: same
- [x] `contracts/interfaces/external/ISSVWhitelistingContract.sol:2` — TP_OBLIGATION: same

**Rule summary:** TP_BUG=0, TP_OBLIGATION=11, FP_SAFE=0, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.signature-replay-domain-reviewed (11)
Obligations: ['permit_nonce_domain_checked', 'signature_replay_domain_reviewed']
Message: Signature/domain/replay logic requires domain, nonce, deadline, malleability, and witness ambiguity evidence.

**Batch rationale:** All hits are `keccak256` hashing for cluster IDs, Merkle leaves, validator PK maps, oracle commitment keys — **not** EIP-712/permit signatures. False-positive rule match.

- [x] `contracts/libraries/ClusterLib.sol:137` — FP_SAFE: clusterId = keccak256(owner, operatorIds); not a signature
- [x] `contracts/libraries/ClusterLib.sol:174` — FP_SAFE: hashClusterData packed fields
- [x] `contracts/libraries/ClusterLib.sol:199` — FP_SAFE: validateClusterOnRegistration clusterId hash
- [x] `contracts/libraries/ValidatorLib.sol:51` — FP_SAFE: hashedPk for validator map key
- [x] `contracts/libraries/ValidatorLib.sol:57` — FP_SAFE: store operatorIds hash | active bit
- [x] `contracts/libraries/ValidatorLib.sol:67` — FP_SAFE: hashOperatorIds mask LSB
- [x] `contracts/modules/SSVClusters.sol:449` — FP_SAFE: Merkle leaf double-hash OpenZeppelin style
- [x] `contracts/modules/SSVDAO.sol:186` — FP_SAFE: commitmentKey = keccak256(blockNum, root); vote key not sig
- [x] `contracts/modules/SSVValidators.sol:266` — FP_SAFE: hashedValidator key lookup
- [x] `contracts/modules/SSVViews.sol:35` — FP_SAFE: getValidator storage key hash
- [x] `contracts/modules/SSVViews.sol:462` — FP_SAFE: getClusterAssetType clusterId hash

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=11, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.assembly (10)
Obligations: ['assembly_audited']
Message: Solidity inline assembly requires a reviewed memory/storage/call-safety invariant.

- [x] `contracts/SSVProxy.sol:8` — FP_SAFE: OZ-style delegatecall with returndatacopy; standard UUPS module routing
- [x] `contracts/deprecated/RegisterAuth.sol:20` — OUT_OF_SCOPE: deprecated diamond slot loader; not in v2 runtime path
- [x] `contracts/libraries/CoreLib.sol:78` — FP_SAFE: extcodesize isContract check
- [x] `contracts/libraries/storage/SSVStorage.sol:52` — FP_SAFE: diamond load slot = keccak-1
- [x] `contracts/libraries/storage/SSVStorageEB.sol:34` — FP_SAFE: diamond load EB
- [x] `contracts/libraries/storage/SSVStorageProtocol.sol:68` — FP_SAFE: diamond load protocol
- [x] `contracts/libraries/storage/SSVStorageReentrancy.sol:22` — FP_SAFE: diamond load reentrancy
- [x] `contracts/libraries/storage/SSVStorageStaking.sol:45` — FP_SAFE: diamond load staking
- [x] `contracts/modules/SSVViews.sol:161` — FP_SAFE: mstore resize dynamic array length
- [x] `contracts/modules/SSVViews.sol:195` — FP_SAFE: mstore resize whitelistedOperatorIds

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=9, OUT_OF_SCOPE=1, NEEDS_HUMAN=0

---

## solidity.eth-value-flow (10)
Obligations: ['eth_value_handled']
Message: Solidity native ETH value flow requires accounting, authorization, failure-handling, and reentrancy evidence.

- [x] `contracts/libraries/CoreLib.sol:34` — TP_OBLIGATION: low-level ETH send; reverts on !success; callers must nonReentrant (see reentrancy rule)
- [x] `contracts/libraries/CoreLib.sol:46` — FP_SAFE: token path (rule cross-fire); not ETH
- [x] `contracts/modules/SSVClusters.sol:156` — FP_SAFE: reactivate `cluster.balance += msg.value` before liq check; no external call before state
- [x] `contracts/modules/SSVClusters.sol:196` — FP_SAFE: deposit credits msg.value; no external call
- [x] `contracts/modules/SSVClusters.sol:200` — FP_SAFE: ClusterDeposited event with msg.value
- [x] `contracts/modules/SSVClusters.sol:279` — FP_SAFE: migrateClusterToETH sets balance = msg.value; CEI then token refund
- [x] `contracts/modules/SSVClusters.sol:340` — FP_SAFE: ClusterMigratedToETH event msg.value
- [x] `contracts/modules/SSVStaking.sol:103` — FP_SAFE: withdrawUnlocked transfers SSV token not ETH (cross-fire)
- [x] `contracts/modules/SSVValidators.sol:38` — FP_SAFE: registerValidator payable → bulk with msg.value credited
- [x] `contracts/modules/SSVValidators.sol:50` — FP_SAFE: bulkRegisterValidator payable same

**Rule summary:** TP_BUG=0, TP_OBLIGATION=1, FP_SAFE=9, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.erc20-value-flow (8)
Obligations: ['erc20_value_conserved']
Message: ERC20 value flow requires supply, balance, event, and failure-handling evidence.

- [x] `contracts/libraries/CoreLib.sol:46` — FP_SAFE: token.transfer checked; TokenTransferFailed
- [x] `contracts/modules/SSVStaking.sol:53` — FP_SAFE: transferFrom on stake; checked bool; 1:1 cSSV mint after
- [x] `contracts/modules/SSVStaking.sol:103` — FP_SAFE: unstake SSV transfer checked
- [x] `contracts/modules/SSVStaking.sol:165` — FP_SAFE: rescueERC20 SafeERC20; excludes SSV/cSSV; proxy onlyOwner
- [x] `contracts/token/CSSVToken.sol:34` — FP_SAFE: _mint onlySSVStaking; supply + balance conserved with stake
- [x] `contracts/token/CSSVToken.sol:38` — FP_SAFE: _burn onlySSVStaking on unstake
- [x] `contracts/token/SSVToken.sol:13` — FP_SAFE: constructor mint to deployer (legacy deploy)
- [x] `contracts/token/SSVToken.sol:22` — FP_SAFE: owner mint (legacy token admin)

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=8, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.cross-contract-token-compatibility (3)
Obligations: ['cross_contract_token_compatibility_reviewed', 'invariant_preservation']
Message: Reward, staking, vesting, or token transfer integration requires token-identity compatibility evidence.

- [x] `contracts/libraries/CoreLib.sol:46` — FP_SAFE: SSV token from diamond storage; known IERC20
- [x] `contracts/modules/SSVStaking.sol:53` — FP_SAFE: transferFrom assumes standard SSV; bool-return checked (not fee-on-transfer)
- [x] `contracts/modules/SSVStaking.sol:103` — FP_SAFE: same token identity on unstake

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=3, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.external-receiver-custody (3)
Obligations: ['external_receiver_custody_reviewed']
Message: Assets, bought tokens, LP tokens, or rewards are sent to a configured receiver; require custody and receiver-validity evidence.

- [x] `contracts/libraries/CoreLib.sol:46` — FP_SAFE: recipient is call-site address (msg.sender / owner paths)
- [x] `contracts/modules/SSVStaking.sol:103` — FP_SAFE: unstake pays msg.sender
- [x] `contracts/modules/SSVStaking.sol:165` — FP_SAFE: rescueERC20 `to` owner-chosen; zero-address reverted

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=3, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.storage-pointer-initialized (3)
Obligations: ['storage_pointer_initialized']
Message: Solidity storage pointer or state initialization finding requires explicit initialization/aliasing evidence.

- [x] `contracts/libraries/OperatorLib.sol:520` — FP_SAFE: `operator` declared then assigned `s.operators[id]` each loop before use
- [x] `contracts/modules/SSVOperatorsWhitelist.sol:48` — FP_SAFE: same assign-before-use pattern
- [x] `contracts/modules/SSVOperatorsWhitelist.sol:79` — FP_SAFE: same assign-before-use pattern

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=3, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.low-level-call (2)
Obligations: ['low_level_call_checked']
Message: Solidity low-level EVM call requires checked failure handling and call-order evidence.

- [x] `contracts/libraries/CoreLib.sol:46` — FP_SAFE: high-level ERC20.transfer (sensor cross-fire), return checked
- [x] `contracts/modules/SSVStaking.sol:103` — FP_SAFE: high-level token.transfer, return checked

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=2, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.reentrancy-boundary (1)
Obligations: ['reentrancy_protected']
Message: Solidity external-call path requires reentrancy strategy evidence.

- [x] `contracts/libraries/CoreLib.sol:34` — TP_OBLIGATION: ETH `.call` is the shared exit; production withdraw/liquidate/claim/operator withdraw use `nonReentrant`; intentional unprotected paths (deposit/register) have no external call before state write — document call-site matrix for Proof

**Rule summary:** TP_BUG=0, TP_OBLIGATION=1, FP_SAFE=0, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.allowance-race-reviewed (1)
Obligations: ['allowance_race_reviewed', 'erc20_allowance_authorized']
Message: Allowance mutation can race or deliberately preserve ERC20 approval semantics; require safe-update or accepted-risk evidence.

- [x] `contracts/modules/SSVDAO.sol:189` — FP_SAFE: `hasVoted[commitmentKey][oracleId]=true` is oracle vote flag, not ERC20 allowance — false positive

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=1, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## solidity.erc20-allowance-authority (1)
Obligations: ['erc20_allowance_authorized']
Message: ERC20 delegated spending requires allowance, infinite-allowance, and permit authorization evidence.

- [x] `contracts/modules/SSVStaking.sol:53` — FP_SAFE: stake uses transferFrom(msg.sender); user-granted allowance standard; no permit path

**Rule summary:** TP_BUG=0, TP_OBLIGATION=0, FP_SAFE=1, OUT_OF_SCOPE=0, NEEDS_HUMAN=0

---

## Grand totals (233 locations)

| Disposition | Count |
|-------------|------:|
| TP_BUG | **0** |
| TP_OBLIGATION | **24** |
| FP_SAFE | **198** |
| OUT_OF_SCOPE | **11** |
| NEEDS_HUMAN | **0** |
| **Sum** | **233** |

**New Medium+ from this pass:** none (existing SEC-SSV-01/03 remain the Med+ set).  
**Mapped known issues:** SEC-SSV-01 (block-dependence fee declare/execute), SEC-SSV-02 (fixed-point empty stake).  
**SEC-SSV-03/04** not primary OpenGrep hits; covered in prior manual hunt.
