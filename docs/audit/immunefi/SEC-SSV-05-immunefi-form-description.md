# SEC-SSV-05 — Immunefi form description

**Title (suggested):** SSV empty-remove leaves sticky EB; migrateClusterToETH injects phantom operator/DAO vUnits and drains shared ETH via operator earnings

**Impact(s):** Theft of unclaimed yield (primary); Temporary freezing of funds (secondary)

**Severity:** High

---

## Brief/Intro

On legacy SSV clusters, removing all validators does **not** clear an explicit effective-balance snapshot (`clusterEB.vUnits`). Migrating that empty cluster to ETH with `msg.value = 0` then treats the full sticky `vUnits` as **deviation**, permanently inflating each live operator’s `operatorEthVUnits` and `daoTotalEthVUnits` with **no** paying validators and **no** cluster collateral. Operators accrue and withdraw those phantom earnings from the **shared** network proxy balance—ETH that also backs other users’ cluster deposits—so an unprivileged attacker who owns the attack cluster’s operators can continuously drain protocol float (theft of unclaimed yield / fee claimables), with possible temporary freezes of other withdrawals when free ETH is exhausted.

---

## Vulnerability Details

### Background

v2 introduces ETH fee accounting and effective-balance (EB) weighted units. Clusters may still exist as **VERSION_SSV** until `migrateClusterToETH`. EB for SSV is stored in `clusterEB.vUnits` mainly to prepare for migration; SSV fee burn itself still uses validator counts, not EB.

Operator ETH earnings use a **deviation-only** model:

```text
effectiveVUnits = operatorEthVUnits[op] + ethValidatorCount × BPS_DENOMINATOR
```

So a non-zero `operatorEthVUnits` alone is enough to accrue fees every block even when `ethValidatorCount == 0`.

### Root cause chain

**1. SSV `updateClusterBalance` only snapshots EB**

On VERSION_SSV, balance updates do not sync operator/DAO ETH deviation; they only write the EB snapshot (preparing for future migration):

```solidity
// SSVClusters._updateClusterBalanceInternal — SSV branch
} else {
    // SSV clusters: only update EB snapshot (preparing for future migration)
    _updateEBSnapshot(seb, clusterId, ctx.blockNum, newVUnits);
}
```

**2. SSV validator remove never touches `clusterEB`**

On VERSION_ETH, empty remove cleans remaining deviation and **zeros** `ebSnapshot.vUnits`. On VERSION_SSV, remove only updates SSV indices/counts and the cluster hash—**no EB clear**:

```solidity
// SSVValidators._bulkRemoveValidator — VERSION_SSV branch (simplified)
} else if (version == VERSION_SSV) {
    // settle SSV operators / DAO / balance...
    cluster.validatorCount -= validatorsRemoved;
    s.clusters[hashedCluster] = cluster.hashClusterData();
    // ← clusterEB.vUnits NOT modified
}
```

So after empty remove, state can be: `validatorCount == 0` **and** `clusterEB.vUnits` still high (sticky).

**3. Empty clusters are never liquidatable**

```solidity
// ClusterLib.isLiquidatableWithEB
if (cluster.validatorCount == 0) return false;
```

Therefore `migrateClusterToETH` with `validatorCount == 0` and `msg.value == 0` does **not** hit `InsufficientBalance`.

**4. Migration injects full sticky units as deviation**

```solidity
// SSVClusters.migrateClusterToETH (relevant part)
uint64 vUnitsCluster = ebSnapshot.vUnits;
if (vUnitsCluster > 0) {
    uint64 baseline = uint64(cluster.validatorCount) * BPS_DENOMINATOR;
    if (vUnitsCluster > baseline) {
        uint64 deviation = vUnitsCluster - baseline;
        sp.daoTotalEthVUnits += deviation;
        for (...) {
            if (s.operators[operatorIds[i]].ethSnapshot.block == 0) continue;
            seb.operatorEthVUnits[operatorIds[i]] += deviation;
        }
    }
}
```

When `validatorCount == 0`, `baseline == 0`, so **`deviation == full sticky vUnits`**. Migration also calls `updateDAO(true, 0)` (no ETH validator count) while still crediting phantom units. Live operators get `ensureETHDefaults` on first ETH path so they accrue at the default ETH fee.

**5. Cash-out is production operator earnings**

`withdrawAllOperatorEarnings` settles `updateSnapshotSt` (using phantom `effectiveVUnits`) and pays via `CoreLib.transferBalance` from the **same** contract holding all cluster deposits—no per-cluster escrow.

### Attacker model (unprivileged, realistic)

This is **Scenario A**, not “hope third-party operators are evil”:

1. `registerOperator` is permissionless (private ops + whitelist self is a **documented** solo/private-cluster path).
2. Attacker is cluster owner of a **pre-v2 SSV** cluster on that operator set (legacy SSV clusters cannot be created the same way after cutover; PoC uses full pre-upgrade → upgrade path).
3. While still SSV and nonempty, oracle / `updateClusterBalance` writes explicit EB (even **32 ETH** is enough for mechanism; MAX_EB only scales impact).
4. Empty `bulkRemoveValidator` → sticky EB.
5. `migrateClusterToETH{value: 0}`.
6. Mine blocks; `withdrawAllOperatorEarnings` on attacker ops.

Victims need **not** use the attacker’s operators—only the shared proxy ETH (proven with a victim cluster on a **distinct** operator set).

### Contrast with SEC-SSV-03

ETH empty-remove **zeros** EB → fee **undercharge** after re-register.  
This bug is the **opposite** direction on the **SSV → migrate** surface: sticky EB → phantom **over-credit** of operator/DAO units.

### Persistence

- Third parties cannot liquidate `vc == 0` empty migrated clusters.
- Operationally sticky if oracles omit empty-cluster leaves (no normal zero-validator row).
- Not hard-immutable: if a root commits `(clusterId, effectiveBalance = 0)`, `updateClusterBalance` can clear units (limits allow EB=0 only when `vc==0`). Durable fix is still code-level.

### Proof of Concept

Hardhat suite (6 tests), including production E2E:

```bash
mkdir -p test/integration/audit
# copy sec-ssv-05-sticky-eb-phantom-vunits.test.ts into that path
npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
# Expected: 6 passing
```

Secret PoC gist: https://gist.github.com/buger/2f845a13aea65a64c1dc35ba3e5d2bc3  
(README + test only; copy path documented in gist.)

---

## Impact Details

### Selected Immunefi impacts (in scope)

| Selection | Why |
|-----------|-----|
| **Theft of unclaimed yield** (**primary**) | Cash-out is operator/network **fee/earnings** APIs; claimables are inflated without matching work/collateral from the attack cluster. |
| **Temporary freezing of funds** (secondary) | When free proxy ETH is exhausted, other `withdrawAllOperatorEarnings` / claim paths can revert with `ETHTransferFailed` until more ETH arrives or accounting is fixed. |

**Not selected as primary:** “Direct theft of user funds other than unclaimed yield” / “Protocol insolvency” (Critical). Those are **arguable** because physical ETH is fungible with deposits, but the privileged cash-out path is **earnings**, so the conservative, matching program class is **High — theft of unclaimed yield**.

### Economic mechanism of loss

| Who | Loss |
|-----|------|
| Other cluster depositors / protocol float | Physical ETH leaves the proxy as “operator earnings” without a funded burn from the attacker’s empty migrated cluster. |
| Honest operators / stakers | Competition for remaining float; possible temporary inability to withdraw claims. |
| Attacker | Captures phantom operator earnings (and may share inflated network-fee side if they also stake). |

### Scale (worst case)

- Explicit EB up to **MAX_EB 2048 ETH/validator** → `vUnits = N × 640_000`.
- Accrual per live operator per block ≈  
  `ethFee × effectiveVUnits / BPS` (with `effectiveVUnits` ≈ full sticky deviation when ethValidatorCount=0).
- Continuous until float is drained or units are cleared; attacker will not self-liquidate.
- Bounded by fee caps, operator capacity, and **live free ETH**, not unbounded mint of new tokens.

### Funds at risk (framing for payment)

- **At risk:** ETH held on the in-scope **SSV Network** proxy (`0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1`), program-listed ~multi‑million float—**rate-limited** drain of fee claimables backed by that float, not a single-tx full TVL wipe.
- **Preconditions for live exploit:** remaining unmigrated SSV clusters with explicit EB (or ability to set EB before empty remove), then migrate. Pure post-upgrade ETH-native clusters do not take this path.
- **PoC demonstrates:** after production migrate, attacker withdraw reduces proxy balance and increases attacker balance by the same amount, funded by a victim deposit on **other** operators.

### Severity recommendation

**High** — matches selected impact **theft of unclaimed yield**, unprivileged end-to-end path, shared-pool cash-out proven.

---

## References

**Code (ssv-network v2)**

- `contracts/modules/SSVValidators.sol` — `_bulkRemoveValidator` VERSION_SSV vs VERSION_ETH empty EB cleanup  
- `contracts/modules/SSVClusters.sol` — `migrateClusterToETH`, `_updateClusterBalanceInternal` SSV branch  
- `contracts/libraries/ClusterLib.sol` — `isLiquidatableWithEB` (`vc==0` → false), `getVUnits`  
- `contracts/libraries/OperatorLib.sol` — `updateSnapshotSt` / deviation-only `effectiveVUnits`, `ensureETHDefaults`  
- `contracts/modules/SSVOperators.sol` — `withdrawAllOperatorEarnings`  
- `contracts/libraries/CoreLib.sol` — `transferBalance` (shared contract ETH)

**Docs / product**

- https://docs.ssv.network/stakers/solo-stakers/ (self-run / private operator clusters)  
- https://docs.ssv.network/build/smart-contracts/ssvnetwork (`registerOperator`, private flag)  
- Repo SPEC/FLOWS: EB dual path, migration, ETH operator fee model  

**Program**

- https://immunefi.com/bug-bounty/ssvnetwork/scope/  
- Asset: SSV Network `0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1`  
- Impacts: Theft of unclaimed yield; Temporary freezing of funds  

**PoC**

- Secret gist: https://gist.github.com/buger/2f845a13aea65a64c1dc35ba3e5d2bc3  
- In-repo: `test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts` (6 tests)

**Related (not this report)**

- Opposite residual: empty **ETH** remove zeros EB (SEC-SSV-03 / Quantstamp SSV-4 class)—different surface and impact.
