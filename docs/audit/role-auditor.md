# Role: auditor — external adversarial second opinion

**Date:** 2026-07-10  
**Repo:** `/Users/buger/go/src/ssv-network`  
**Stance:** FACTS ONLY; never approve/waive. Severity rated on reachability-anchored impact. Prefer Immunefi Medium+ with unprivileged reachability over admin-only paths.  
**Scope:** Production `contracts/**` excluding `contracts/test/**`, mocks, harnesses.  
**Known issues (do not re-file unless stronger variant):** SEC-SSV-01 (Med), SEC-SSV-02 (Low), SEC-SSV-03 (Med), SEC-SSV-04 (Low).

---

## 1. Surfaces reviewed

| Surface | Absolute paths | Abuse classes checked |
|---------|----------------|----------------------|
| Proxy / routing / UUPS | `contracts/SSVNetwork.sol`, `contracts/SSVProxy.sol`, `contracts/SSVNetworkViews.sol`, `contracts/upgrades/mainnet/SSVNetworkSSVStakingUpgrade.sol` | Auth on admin entrypoints, delegatecall to zero module, initializer/reinitializer, upgrade fee migration |
| Clusters (ETH/SSV) | `contracts/modules/SSVClusters.sol`, `contracts/libraries/ClusterLib.sol` | Liquidate/withdraw races, deposit/reactivate/migrate value flow, EB update order, auto-liq incentive, dual-cluster version gates |
| Validators | `contracts/modules/SSVValidators.sol`, `contracts/libraries/ValidatorLib.sol` | Bulk register/remove auth, empty-cluster EB zeroing, pubkey state, whitelist only on register |
| Operators + whitelist | `contracts/modules/SSVOperators.sol`, `contracts/modules/SSVOperatorsWhitelist.sol`, `contracts/libraries/OperatorLib.sol`, `contracts/whitelisting/BasicWhitelisting.sol` | Fee declare/execute/reduce, earnings withdraw CEI, removeOperator abandon, privacy/whitelist ACL, increase-limit bypass |
| DAO / oracle | `contracts/modules/SSVDAO.sol` | `commitRoot` quorum/freeze, equal-weight voting, owner-only params, SSV network earnings withdraw |
| Staking / cSSV | `contracts/modules/SSVStaking.sol`, `contracts/token/CSSVToken.sol`, `contracts/libraries/storage/SSVStorageStaking.sol` | 1:1 mint/burn, empty-supply fee orphan, claim/unstake reentrancy, transfer hook settle, rescueERC20 ACL |
| Protocol / packed math | `contracts/libraries/ProtocolLib.sol`, `contracts/libraries/SSVPackedLib.sol`, `contracts/libraries/SSVCoreTypes.sol`, `contracts/libraries/CoreLib.sol` | DAO vUnits conservation, ETH/SSV index accrual, precision floors, ETH transfer failure mode |
| Diamond storage | `contracts/libraries/storage/SSVStorage.sol`, `SSVStorageProtocol.sol`, `SSVStorageEB.sol`, `SSVStorageReentrancy.sol` | Slot isolation, reentrancy status init (0 ≡ not entered) |
| Tokens | `contracts/token/SSVToken.sol`, `contracts/token/CSSVToken.sol` | Mint ACL, transfer hook conditions, non-standard ERC20 N/A for prod SSV |

**Method:** Direct source read of modules/libraries above; cross-check against `proof/known-issues/SEC-SSV-0{1,2,3,4}.yaml`, prior agent/manual notes, and Immunefi Med+ filter (theft / freeze / grief with stated attacker model).

---

## 2. New findings

### No new Medium+ Immunefi-eligible findings

After a full adversarial pass of the production surface, **no new issue** was substantiated that:

1. is **not** already captured by SEC-SSV-01..04, **and**
2. meets **Medium+** impact with a clear **reachability** story (prefer unprivileged / operator-owner / cluster-owner over pure DAO misconfig).

**Explicit statement:** **no new Med+.**

The live Medium+ candidate set remains exactly:

| ID | Severity | Unprivileged path | One-line |
|----|----------|-------------------|----------|
| SEC-SSV-01 | Medium | Operator owner (pending fee request) | Incomplete `UPGRADE_TIMESTAMP` guard + no `FeeExceedsIncreaseLimit` on `executeOperatorFee` |
| SEC-SSV-03 | Medium | Cluster owner | Empty remove → re-register zeros explicit EB → fee undercharge until oracle/`updateClusterBalance` |

Lows remain SEC-SSV-02 (empty cSSV fee orphan) and SEC-SSV-04 (direct `liquidate` without latest EB).

---

## 3. Hunt results by abuse class (facts)

### 3.1 Auth / access control

| Check | Result |
|-------|--------|
| Owner-only DAO/module/upgrade at proxy | `onlyOwner` on fee params, `updateModule`, `rescueERC20`, `replaceOracle`, `_authorizeUpgrade` — `contracts/SSVNetwork.sol` |
| Module contracts lack Ownable | Correct: ACL enforced at proxy before `_delegate`; diamond storage is proxy storage |
| Operator owner | `OperatorLib.checkOwner` on fee/earnings/privacy/whitelist mutators |
| Cluster owner | Cluster id `keccak256(owner, operatorIds)`; mutators bind `msg.sender` or explicit `clusterOwner` + hash check |
| cSSV mint/burn | `CSSVToken.onlySSVStaking`; constructor pins staking to **proxy** address |
| `onCSSVTransfer` | `msg.sender != CSSV_ADDRESS` reverts; mint/burn skip hook (`from==0` / `to==0`) |
| Oracle `commitRoot` | `oracleIdOf[msg.sender] != 0` |
| Whitelist on **register** only | Private ops: bitmap → legacy address → whitelisting contract `isWhitelisted` (view/`staticcall`). Reactivate/migrate do not re-check — existing economic relationship, not new-registration bypass |

**No unprivileged ACL bypass found** that mutates another party’s balances, fees, or stake.

### 3.2 Reentrancy

| Path | Guard / CEI |
|------|-------------|
| `liquidate`, `liquidateSSV`, `withdraw`, `reactivate`, `updateClusterBalance` | `nonReentrant`; state written before `CoreLib.transferBalance` / token transfer |
| Operator earnings / `removeOperator` | `nonReentrant`; balance zeroed/reduced before transfer |
| Staking stake/unstake/claim/sync/rescue | `nonReentrant`; claim reduces `accrued` + pools before ETH send |
| `deposit`, `registerValidator*`, `removeValidator*`, `migrateClusterToETH` | **No** `nonReentrant`; no untrusted external call before state commit on happy path (whitelist is staticcall; SSV token is standard OZ ERC-20) |
| Shared guard slot | `SSVReentrancyGuardLib` + `SSVStorageReentrancy` — cross-module reentry into other `nonReentrant` functions blocked |
| Status `0` uninitialized | Treated as not-entered (`ENTERED == 2` only) |

**No reentrancy → double-pay / double-liquidate / reward replay** path found.

### 3.3 Economic grief / fee accounting

| Vector | Result |
|--------|--------|
| ETH cluster fee vs operator accrual | Floor math; multi-op `Σ floor ≤ floor(sum)` → dust stays in contract (safe direction for solvency) |
| DVT full vUnits per operator | Intentional: each active op accrues `fee × full cluster effectiveVUnits` |
| Empty remove + re-register EB reset | **SEC-SSV-03** (not re-filed) |
| Partial remove keeps full deviation on remaining validators | Temporary **overcharge** of owner until oracle update; owner-triggered; **not Med+** (self-inflicted; opposite direction of SEC-SSV-03) |
| Stale EB on `liquidate()` | **SEC-SSV-04** (not re-filed) |
| Empty cSSV `syncFees` | **SEC-SSV-02** (not re-filed); first `stake` also syncs before mint |
| Pool shortfall if liquidators lag | Quantstamp SSV-10 class; operational; not new unprivileged principal theft gadget |
| Operator fee execute vs increase limit | Declare enforces; execute does not re-check — **material for SEC-SSV-01** (pre-upgrade / wrong-scale request); pure post-upgrade ETH path is intentional time-delay after declare-time check |
| `removeOperator` with live validators | Intentionally allowed (SSV-5); freezes removed op fee; remaining ops continue |

### 3.4 Freezes

| Vector | Result |
|--------|--------|
| `claimEthRewards` / operator withdraw `ETHTransferFailed` under insolvency | Temporary reward freeze; SSV principal via unstake path separate; SSV-10 residual |
| `commitRoot` when `cSSV.totalSupply() < oracleCount` | EB root progress stalls; fixable by any party staking `MINIMAL_STAKING_AMOUNT`; not permanent user-fund freeze |
| Equal-weight offline oracles below quorum | Permissioned set; owner `replaceOracle` recovery |
| `MAX_PENDING_REQUESTS` (2000) | Self-cap on unstake queue; not cross-user |
| `operatorsPKs` not cleared on `removeOperator` | Same BLS PK cannot re-register; self-inflicted identity burn; **Info/Low**, not fund freeze |
| Unset module → `delegatecall(0)` success | Incomplete upgrade window only; false success without value movement (UP-03 class Low) |

### 3.5 Theft of principal

| Vector | Result |
|--------|--------|
| Cluster ETH drain by non-owner | `withdraw` requires owner; `liquidate` requires liquidatable (or owner self-liq); state hash binds cluster |
| Operator earnings drain | `checkOwner` + CEI |
| Staking SSV principal | 1:1 cSSV; burn then pending request; `withdrawUnlocked` pays recorded amounts only |
| `rescueERC20` | Proxy `onlyOwner`; forbids SSV + cSSV |
| Forged EB merkle leaf | Double-hash leaf; needs committed root; oracles are permissioned |
| Cross-cluster socialized insolvency | Residual shared-pool risk under liquidator lag — not targeted theft primitive |

**No unprivileged principal-theft path** (cluster ETH, operator balance, or staked SSV) was proven beyond known liquidation/insolvency economics.

---

## 4. Near-misses (explicitly not filed as new Med+)

1. **Partial-remove EB deviation retention** — `SSVValidators._bulkRemoveValidator` subtracts only baseline from `ebSnapshot.vUnits` while leaving full deviation; remaining validators temporarily over-billed until `updateClusterBalance`. Owner-only; overcharge ≠ undercharge exploit.  
2. **`operatorsPKs` immortal after remove** — `SSVOperators.removeOperator` never deletes `operatorsPKs[hashedPk]`; PK permanently unusable. Self-grief / design.  
3. **`executeOperatorFee` skips increase-limit recheck** — by design for post-declare delay; only elevates with pre-upgrade / wrong packing (**SEC-SSV-01**).  
4. **Zero-module delegatecall success** — upgrade operational risk, not runtime theft.  
5. **Oracle/cSSV supply coupling** — can extend EB-restore lag for SEC-SSV-03 windows but requires empty/low stake market; does not independently meet Med+ theft/freeze of user principal.  
6. **Whitelist contract chosen by operator** — malicious `isWhitelisted` is operator-trusted; view/staticcall cannot mutate SSV storage.

---

## 5. Differences from existing SEC-SSV-*

| Known ID | This pass | Difference / stronger variant? |
|----------|-----------|--------------------------------|
| **SEC-SSV-01** | Confirmed still present in `SSVOperators.executeOperatorFee` (`approvalBeginTime <= UPGRADE_TIMESTAMP` only; no `FeeExceedsIncreaseLimit` on execute) | **No stronger variant.** Still Medium; live residual depends on in-flight pre-upgrade requests / fixed `UPGRADE_TIMESTAMP`. Post-upgrade pure-ETH declare→execute without increase recheck alone is **not** a new Med+ (declare already gated). |
| **SEC-SSV-02** | Confirmed `_syncFees` skips `accEthPerShare` when `totalSupply==0` but advances pool watermark | **No stronger variant.** Still Low (protocol yield orphan, not user principal). |
| **SEC-SSV-03** | Confirmed empty path zeros `ebSnapshot.vUnits` and register only bumps when `vUnits > 0` | **No stronger variant.** Partial-remove path is **overcharge** (not a stronger undercharge). Compound softer liquidation threshold already in SEC-SSV-03 calibration. |
| **SEC-SSV-04** | Confirmed `liquidate` uses `getVUnits` without `MustUseLatestRoot` | **No stronger variant.** Still Low; permissionless `updateClusterBalance` remains the high-EB liquidation path. |

---

## 6. Evidence anchors (file:line)

| Topic | Location |
|-------|----------|
| Liquidate + non-owner threshold | `contracts/modules/SSVClusters.sol:31-64` |
| Withdraw settle + post-check | `contracts/modules/SSVClusters.sol:206-254` |
| EB update order + auto-liq pays `msg.sender` | `contracts/modules/SSVClusters.sol:388-550` |
| Empty EB zero on remove | `contracts/modules/SSVValidators.sol:204-224` |
| Register only adds baseline if `vUnits > 0` | `contracts/modules/SSVValidators.sol:136-141` |
| Implicit `getVUnits` | `contracts/libraries/ClusterLib.sol:285-297` |
| Fee execute upgrade guard | `contracts/modules/SSVOperators.sol:146-175` |
| Fee increase limit on declare only | `contracts/modules/SSVOperators.sol:130-133` |
| Empty stake fee skip | `contracts/modules/SSVStaking.sol:199-206` |
| Claim CEI | `contracts/modules/SSVStaking.sol:113-150` |
| commitRoot oracle + zero supply | `contracts/modules/SSVDAO.sol:168-220` |
| Proxy onlyOwner routing | `contracts/SSVNetwork.sol:225-226`, `336-412` |
| CSSV hook skip mint/burn | `contracts/token/CSSVToken.sol:26-30` |

---

## 7. Immunefi / severity summary

| Class | Count this pass |
|-------|----------------:|
| **New Critical/High** | **0** |
| **New Medium+** | **0** |
| **New Low (filed)** | **0** (near-misses documented only) |
| **Known Med+ retained** | **2** (SEC-SSV-01, SEC-SSV-03) |
| **Known Low retained** | **2** (SEC-SSV-02, SEC-SSV-04) |

**Auditor verdict:** Production contracts under scope show **no new Medium+** issue beyond the existing SEC-SSV set. This report does **not** waive SEC-SSV-01/03; it only states that a second full pass did not produce an additional Med+ claim with independent reachability and impact.

---

## 8. Out of scope / not claimed

- Pure DAO parameter misconfiguration without unprivileged amplification  
- Off-chain oracle honesty beyond on-chain quorum rules  
- `contracts/test/**`, mocks, harnesses  
- Historical Quantstamp issues already fixed (SSV-1/3/7/8 per prior cluster agent report)  
- Gas grief / block stuffing without fund impact above nuisance
