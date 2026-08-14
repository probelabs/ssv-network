# Role: amm-defi-audit (adapted for SSV)

**Date:** 2026-07-10 (reconfirmed **2026-07-21**)  
**Scope:** Production `contracts/**` fee / stake / liquidation economics  
**PARTIAL ROLE ONLY:** conservation, fixed-point rounding, empty-supply reward schedules — **not** CLMM/LO/book-match, slippage, or tick math (N/A to SSV DVT staking).  
**Lenses used:** value conservation, fixed-point rounding, fee/burn consistency, empty-supply reward schedules, delegated execution bounds, liquidation grief — **not** CLMM/LO match matrix  
**Excluded as duplicates:** SEC-SSV-01..05 (already filed)

### 2026-07-21 reconfirm

| Obligation (in partial scope) | Coverage | Vector / KI |
|-------------------------------|----------|-------------|
| `erc20_value_conserved` | SSV/cSSV 1:1 mint/burn; CoreLib transfers | `V-SSV-TOKEN-CONSERVATION`, `V-STK-CSSV-CONSERVATION` closed-null |
| `fixed_point_rounding_reviewed` | PackedETH/SSV floors; claim dust | `V-SSV-FIXED-POINT-SCALE` closed-ki → SEC-SSV-01 residual |
| `empty_liquidity_reward_time_reviewed` / STK empty supply | `_syncFees` when `totalSupply==0` | `V-STK-REWARD-INDEX` → **SEC-SSV-02** |
| LO/CLMM classes (`limit_order_*`, `amm_price_*`, …) | **Suppressed / N/A** | No order book; not exercised this role |

Audit checks this pass: `obligation_evidence_complete` ✓, `mcdc_coverage` ✓, `vector_campaign_hygiene` ✓; `known_issue_complete` ✓ after evidence freshness re-stamp.

## Verdict

**No new Medium+ findings.**

ETH/SSV conservation and reward math hold under active liquidation + non-empty cSSV supply. Residual insolvency and yield-orphan paths are known design / already recorded (SSV-10, SEC-SSV-02/04, BUG-6). None meet a new unprivileged Med+ bar.

---

## Hunt vectors

| # | Lens | Result |
|---|------|--------|
| 1 | ETH pool conservation (clusters ↔ operators ↔ DAO/stakers) | **Holds** when liquidators settle within threshold window; **breaks to shortfall** if lag past balance floor (SSV-10 residual) |
| 2 | Fee burn vs operator accrual insolvency | Cluster floors at 0; operators/DAO keep accruing until liquidate. **No pure-math permanent over-claim** beyond lag buffer |
| 3 | Fixed-point / multi-party rounding | Floors favor pool: Σ op floors ≤ cluster op burn; multi-cluster net burn ≤ single DAO floor by ≤ dust. **Solvency-safe** |
| 4 | Empty cSSV reward schedule | **SEC-SSV-02 / BUG-6** — orphan watermark; not re-filed |
| 5 | cSSV 1:1 vs vault share inflation | **Safe** — receipt mint/burn 1:1; rewards via `accEthPerShare`, not share price |
| 6 | Network fee → stakers path | Exclusive claim via `claimEthRewards` (no `withdrawNetworkETHEarnings`); double-subtract pool + `ethDaoBalance` |
| 7 | Liquidator lag / zero residual incentive | **SSV-10 residual** — temporary reward freeze if free ETH < claimables; not new gadget |
| 8 | Stale EB liquidate | **SEC-SSV-04** — not re-filed |
| 9 | Delegated permissionless EB update | Bound by oracle Merkle root + latest block; auto-liq pays residual (intended) |

---

## 1. ETH conservation (facts)

**Invariant (SPEC/FLOWS):**

```
contract.balance ≈ Σ settled ETH cluster balances
                 + Σ operator ethSnapshot earnings
                 + ProtocolLib.networkTotalEarnings()   // ethDaoBalance + pending
```

**Sources of free ETH**

| Inflow | Path |
|--------|------|
| Cluster deposit / register / reactivate / migrate | `msg.value` → cluster.balance |
| External donation | Improves physical solvency only (no claim mint) |

**Outflows**

| Outflow | Accounting debit |
|---------|------------------|
| Cluster withdraw / liquidate residual | cluster.balance |
| Operator withdraw earnings | ethSnapshot.balance |
| Staker `claimEthRewards` | `stakingEthPoolBalance` **and** `ethDaoBalance` |

**Network fee bucket:** `ethDaoBalance` is **only** reduced by staker claims (no DAO ETH withdraw). SSV-side `withdrawNetworkSSVEarnings` is separate (`daoBalance`).

**Test anchor:** `test/helpers/invariants.ts` `checkETHConservation` asserts `contractETH >= accounted` (allows positive dust only).

---

## 2. Fee burn vs operator accrual

### Cluster burn (ETH)

```307:320:contracts/libraries/ClusterLib.sol
    function updateBalanceWithEB(...) internal view {
        uint64 vUnits = getVUnits(clusterId, cluster.validatorCount);
        ...
        uint128 networkFeeUnits = (idxNet * units) / BPS_DENOMINATOR;
        uint128 usageUnits = (idxOp * units) / BPS_DENOMINATOR + networkFeeUnits;
        uint256 usage = uint256(usageUnits) * ETH_DEDUCTED_DIGITS;
        cluster.balance = usage > cluster.balance ? 0 : cluster.balance - usage;
    }
```

### Operator accrual (ETH)

```58:70:contracts/libraries/OperatorLib.sol
        uint64 effectiveVUnits = storedDeviation + (uint64(operator.ethValidatorCount) * BPS_DENOMINATOR);
        operator.ethSnapshot.index += blockDiffEthFee;
        if (effectiveVUnits != 0 && blockDiffEthFee != 0) {
            uint128 delta = (uint128(blockDiffEthFee) * uint128(effectiveVUnits)) / BPS_DENOMINATOR;
            operator.ethSnapshot.balance = operator.ethSnapshot.balance.add(PackedETH.wrap(_safeUint64(delta)));
        }
```

### DAO / network fee accrual

```84:90:contracts/libraries/ProtocolLib.sol
    function networkTotalEarnings(StorageProtocol storage sp) internal view returns (PackedETH) {
        uint128 units = sp.daoTotalEthVUnits;
        uint128 idx = uint64(block.number) - sp.ethDaoIndexBlockNumber;
        uint128 earningsUnits = (idx * PackedETH.unwrap(sp.ethNetworkFee) * units) / BPS_DENOMINATOR;
        return sp.ethDaoBalance.add(PackedETH.wrap(_safeUint64(earningsUnits)));
    }
```

### Consistency notes

- **DVT fee model:** each operator accrues against **full** cluster EB (not 1/4). Cluster burns `Σ op_fee × vUnits`. Documented; not 4× bug.
- **Deviation model:** `operatorEthVUnits` + baseline tracks sum of cluster vUnits; EB updates apply same delta to ops + `daoTotalEthVUnits`.
- **Rounding direction:** multi-operator floors under-accrue ops vs single cluster floor of sum → dust stays in contract.
- **Asymmetry (material):** when `usage > balance`, cluster **stops** contributing ETH accounting but ops/DAO **continue** until `liquidate` / `updateClusterBalance` auto-liq removes validators from counts. That is **SSV-10 pool shortfall**, not a new code bug.

**Worst-case shortfall (operational):** unbounded in theory if liquidators never clear zero-residual clusters (no bounty). Threshold + liquidator market is the intended backstop (`minimumBlocksBeforeLiquidation`, `minimumLiquidationCollateral`).

---

## 3. Staking rewards (cSSV 1:1 + accumulator)

| Property | Evidence | Status |
|----------|----------|--------|
| 1:1 mint | `stake` → `transferFrom` then `mint(amount)` | No share-price donation |
| 1:1 burn | `requestUnstake` burns then records request | Principal conserved in SSV |
| Empty supply | `_syncFees` skips `accEthPerShare` if `totalSupply==0` but advances pool watermark | **SEC-SSV-02** |
| First stake | `_syncFees` before mint → first stake still sees supply 0 | Same orphan window |
| Claim solvency checks | payout ≤ `stakingEthPoolBalance` and ≤ `ethDaoBalance` | Prevents accounting over-claim |
| Rounding | floor on acc/settle; claim truncates to `ETH_DEDUCTED_DIGITS` | Pool-favoring dust |
| Dust redistribute | SPEC claims forfeit dust → remaining stakers; impl zeros user accrued **without** bumping `accEthPerShare` | **Info** (orphans sub-precision wei) |
| Transfer settle | `CSSVToken._beforeTokenTransfer` → `onCSSVTransfer` settles both sides pre-move | No reward theft via transfer |

```183:207:contracts/modules/SSVStaking.sol
    function _syncFees(StorageStaking storage s) internal {
        ...
        if (totalStaked != 0) {
            newFeesWei = PackedETHLib.unpack(packedNewFees);
            s.accEthPerShare += uint128((newFeesWei * PRECISION) / totalStaked);
        }
        s.stakingEthPoolBalance = current;
        ...
    }
```

**Not a vault inflation surface:** donating ETH/SSV does not mint cSSV or inflate index profitably for an attacker.

---

## 4. Network fee → stakers

Flow:

1. Clusters burn network fee units into reduced `cluster.balance` (physical ETH stays until op/staker withdraw).
2. `daoTotalEthVUnits` drives `networkTotalEarnings` → `ethDaoBalance`.
3. `_syncFees` maps delta into `accEthPerShare`.
4. `claimEthRewards` packs payout, subtracts both watermarks, transfers ETH.

**Facts:**

- Stakers are the **only** ETH network-fee claim path.
- If physical free ETH is consumed by operator withdrawals first under shortfall, `claimEthRewards` can `ETHTransferFailed` → **temporary freeze of yield**, not SSV principal (same SSV-10 family as R7 in `agent-staking-eb.md`).
- Empty-supply windows permanently orphan protocol fee revenue (SEC-SSV-02).

---

## 5. Liquidation economics

| Path | Settles fees? | Uses latest EB? | Pays residual to |
|------|---------------|-----------------|------------------|
| `liquidate` | Yes (ops + cluster) | **No** (stored/implicit `getVUnits`) | `msg.sender` |
| `updateClusterBalance` auto-liq | Yes (old V then apply new V) | **Yes** (must latest root) | `msg.sender` |
| Owner self-liq | Yes | Same as liquidate | owner |

- Stale-low EB on direct `liquidate` → delayed forced exit / underpaid period fees: **SEC-SSV-04**.
- Residual = remaining cluster balance after settle; **no separate bounty**. Zero residual ⇒ weak third-party incentive (ops residual of SSV-10).
- Owner deposit can race liquidators (intended defense).

---

## 6. Explicit non-findings (checked, not filed)

1. **Multi-operator 4× fee** — intentional DVT full-EB charge per operator.
2. **cSSV share inflation / first depositor** — N/A with 1:1 receipt + external accumulator.
3. **Fee-on-transfer SSV** — production `SSVToken` is standard OZ ERC-20.
4. **Reward over-claim via packing** — dual watermark check; floor rounding.
5. **`current.lte(previous)` in `_syncFees`** — claim reduces both watermarks equally; no proven reverse-delta theft.
6. **Removed operator index freeze** — index kept, fee/block zeroed; cluster burn stops growing for that op (by design).
7. **Permissionless `syncFees`** — cannot steal; can only advance orphan watermark when supply=0 (known).

---

## 7. Map to existing IDs (do not re-file)

| Residual | Severity | ID / ref |
|----------|----------|----------|
| Empty cSSV fee orphan | Low | SEC-SSV-02, BUG-6, UP-02 |
| Liquidator lag / pool shortfall | Design / Low residual | Quantstamp SSV-10; agent R7 |
| `liquidate` without latest EB | Low | SEC-SSV-04, SSV-18 |
| EB reset fee undercharge | Medium (existing) | SEC-SSV-03 / SSV-4 |
| Upgrade fee execute guard | Medium (existing) | SEC-SSV-01 |
| Claim dust not redistributed | Info | agent R6 vs SPEC wording |

---

## Source map

| Area | Path |
|------|------|
| Cluster burn / liq check | `/Users/buger/go/src/ssv-network/contracts/libraries/ClusterLib.sol` |
| Operator accrual | `/Users/buger/go/src/ssv-network/contracts/libraries/OperatorLib.sol` |
| DAO earnings | `/Users/buger/go/src/ssv-network/contracts/libraries/ProtocolLib.sol` |
| Liquidate / EB update | `/Users/buger/go/src/ssv-network/contracts/modules/SSVClusters.sol` |
| Staking / claim / sync | `/Users/buger/go/src/ssv-network/contracts/modules/SSVStaking.sol` |
| cSSV hook | `/Users/buger/go/src/ssv-network/contracts/token/CSSVToken.sol` |
| Operator withdraw | `/Users/buger/go/src/ssv-network/contracts/modules/SSVOperators.sol` |

---

## Summary

DeFi-adjacent review of SSV economics found **no new Med+ issues**. Conservation is dual-ledger (cluster residual + op/DAO claimables against one ETH pool) and is solvent only with timely liquidation. Reward path is a standard floor-safe accumulator on 1:1 cSSV receipts. Material residuals already tracked: empty-supply fee orphan, liquidator-lag shortfall, stale-EB liquidate.
