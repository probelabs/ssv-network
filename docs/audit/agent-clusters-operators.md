# Audit: Clusters / Operators / Validators Fee & Balance Paths

**Date:** 2026-07-09  
**Scope:** `SSVClusters`, `SSVOperators`, `SSVValidators`, `ClusterLib`, `OperatorLib`, `ValidatorLib`, `CoreLib`, `SSVReentrancyGuard`  
**Stance:** Adversarial protocol-accounting + Immunefi eligibility (Medium+)  
**Excluded:** Pure DAO admin parameter changes  

## Verdict

**No new Medium+ Immunefi-eligible findings** in the targeted fee/balance paths on the current tree.

Prior Quantstamp v2.0.0 High/Medium issues that touched this surface (SSV-1, SSV-3, SSV-7, SSV-8) are fixed in code. Remaining residual items are known/acknowledged design risks (SSV-4, SSV-5, SSV-10, SSV-12, SSV-14, SSV-18) and do not meet the bar for a new Med+ claim here.

---

## Findings

*(none at Medium+)*

---

## Hunt Coverage

### 1. Liquidate / reactivate / withdraw races

| Check | Result |
|---|---|
| External liquidate settles fees then checks liquidatability | OK — `liquidate` → `updateClusterOperators` → `updateClusterData` → `isLiquidatableWithEB` |
| Owner self-liquidate bypass of threshold | By design (owner can always exit residual) |
| Withdraw settles before amount subtract + post-withdraw liquidatable check | OK — `SSVClusters.sol` L214–247 |
| Deposit front-run of liquidator | Intended defense; not a bug |
| Reactivate re-applies baseline + deviation; solvency check | OK — L142–171 |
| Auto-liq via `updateClusterBalance` pays `msg.sender` | Intended liquidator incentive |
| Liquidate after operator removal with EB deviation | Covered by sanity tests; no revert / double-clean |

**Insolvency lag:** If liquidators fail for the full `minimumBlocksBeforeLiquidation` window, cluster balance can settle to 0 while operators/DAO already accrued full period fees (shared ETH pool shortfall). Protocol assumes active liquidators + threshold buffer (Quantstamp SSV-10 residual). Not unprivileged theft; operational assumption.

### 2. Operator earnings withdraw / reentrancy

| Check | Result |
|---|---|
| `withdrawOperatorEarnings` / `withdrawAll*` / SSV variants | `nonReentrant`; balance reduced before transfer (CEI) |
| `removeOperator` payout | State reset first, then transfer under `nonReentrant` |
| Malicious receive reenter withdraw | Guard blocks (`OperatorEarningsReentrancy` mock pattern) |
| Cross-enter `deposit` / `registerValidator` during operator withdraw | No double-credit: snapshot already settled at current block; balance already decremented |
| Whitelist `isWhitelisted` as reentrancy vector | Interface is `view` → Solidity uses `staticcall`; cannot mutate state |

### 3. Fee burn math / rounding

| Check | Result |
|---|---|
| Cluster ETH usage | `floor(idx * vUnits / BPS) * ETH_DEDUCTED_DIGITS` |
| Operator ETH accrual | `floor(blockDiffFee * effectiveVUnits / BPS)` packed |
| Multi-operator rounding | Σ operator floors ≤ cluster floor(sum); dust stays in contract (safe direction) |
| SSV path packing overflow on usage | 0.8 checked arithmetic reverts on uint64 overflow |
| ETH path large usageUnits | Uses uint128/uint256 intermediates (regression: withdraw.test “usageUnits exceeds uint64”) |
| SSV `isLiquidatable` uint64 product | Overflow would revert liquidation check; not reachable under mainnet-scale packed fees × validators × threshold period |

No path found where operators can permanently over-claim beyond cluster/DAO liabilities via pure math (modulo accepted lag/insolvency buffer above).

### 4. Bulk register without solvent cluster

| Check | Result |
|---|---|
| Solvency after registration | `updateClusterOnRegistration` uses **projected** post-reg vUnits (`stored + delta * BPS` or `validatorCount * BPS`) — SSV-3 fix |
| Empty pubkey / length mismatch | Reverts |
| Removed operator in set | `ensureOperatorExist` (both snapshots zero) reverts — SSV-1 fix |
| Memory write-back after `ensureETHDefaults` | Copy taken **after** storage init — SSV-1 fix (`OperatorLib.sol` L178–181) |

### 5. Whitelist bypass

| Check | Result |
|---|---|
| Bitmap bit set | Passes without legacy check |
| Legacy EOA / contract whitelist | Correct `isWhitelistingContract && isWhitelisted` gate |
| Public operator (`whitelisted == false`) | No check (by design) |
| Reactivate / migrate without whitelist re-check | By design for existing economic relationship; not auth bypass for *new* registration |
| Register still requires whitelist for private ops | Enforced only on registration path |

No unprivileged bypass of private-operator registration auth found.

### 6. Balance update order (`updateClusterBalance` vs transfers)

| Check | Result |
|---|---|
| Fee settle with old vUnits before applying new | OK — `_applyClusterFeeUpdates` then `_updateOperatorVUnits` / snapshot |
| Auto-liq decrements `ethValidatorCount` only when `ethSnapshot.block != 0` | SSV-7 fix |
| Deviation cleanup on liq once; inactive remove skips second subtract | SSV-8 fix (`cluster.active` gate) |
| `deposit` no fee settle | OK; next mutative path settles |
| `migrateClusterToETH` writes cluster state before SSV refund | CEI; SSV token is standard ERC20 (no hooks) |
| `migrateClusterToETH` / `registerValidator` lack `nonReentrant` | No state-mutating external calls on happy path (whitelist is staticcall) |

---

## Residual / out-of-scope notes (not claimed as new Med+)

These were reviewed and intentionally **not** filed as new findings:

1. **SSV-4 (Ack Medium):** Empty-cluster remove → re-register resets explicit EB to implicit 32 ETH baseline until next oracle update → temporary fee undercharge. Team accepted for v2.0.0 (oracle cadence + ops incentives).
2. **SSV-5 (Ack Medium):** `removeOperator` allowed with live validators — fault-tolerance degradation; intentional operator autonomy.
3. **SSV-10 / pool shortfall:** Owner can remove validators / withdraw near threshold; liquidator-lag can leave operator/DAO claims > cluster residual. Design + ops assumption.
4. **SSV-12 (Ack Low):** Sub-baseline deviation branch adds `operatorEthVUnits`; unreachable under EB min 32 ETH/validator invariant.
5. **SSV-14 (Ack Low):** Phantom operators extract fees without infrastructure — no registration bond by design.
6. **SSV-18 (Ack Low):** Direct `liquidate` does not force latest EB; stale low EB underpays operators for the lag window.
7. **Zero-fee operators permanent:** `FeeIncreaseNotAllowed` blocks 0→N fee; intentional max-increase-limit integrity.

---

## Obligation classes tested

| Class | Outcome |
|---|---|
| Conservation of ETH liabilities (clusters + operators + DAO) | Holds modulo dust + liquidator-lag residual |
| No double-claim operator earnings | Holds (CEI + reentrancy guard) |
| No unprivileged cluster drain | Holds |
| No register into insolvent post-state | Holds (projected vUnits) |
| No whitelist auth bypass on register | Holds |
| No permanent freeze of cluster/operator funds via fee math | Holds under realistic params |

---

## Reproducer notes

No Med+ PoC. Regression anchors for fixed issues:

- `test/sanity/ssv3-stale-vunits-liquidation.test.ts` — post-reg vUnits solvency  
- `test/unit/SSVValidator/bug4-double-deviation-liquidated.test.ts` — no double deviation clean  
- `test/sanity/removed-operator-with-deviated-cluster.test.ts` — liq after remove + EB  
- `contracts/test/mocks/OperatorEarningsReentrancy.sol` — earnings reentrancy  

---

## Files reviewed (absolute)

- `/Users/buger/go/src/ssv-network/contracts/modules/SSVClusters.sol`
- `/Users/buger/go/src/ssv-network/contracts/modules/SSVOperators.sol`
- `/Users/buger/go/src/ssv-network/contracts/modules/SSVValidators.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/ClusterLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/OperatorLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/ValidatorLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/CoreLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/ProtocolLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/abstract/SSVReentrancyGuard.sol`
- `/Users/buger/go/src/ssv-network/contracts/audits/2026-04-10_Quantstamp_v2.0.0.pdf` (fix status cross-check)
