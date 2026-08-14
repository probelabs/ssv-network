# Incomplete #614 residual: SSV partial remove leaves sticky EB; migrate overstates operator/DAO vUnits (live modules)

**Severity:** Medium  
**Impact(s):** Theft of unclaimed yield (fee overcharge); Griefing  
**Asset:** SSV Network proxy — [`0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1`](https://etherscan.io/address/0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1)  
**PoC:** https://gist.github.com/buger/46a55d88b56db329bbe232f97835d3fd

**Not a re-submission** of the closed empty sticky effective-balance finding (prior knowledge of PR #614).

---

## TL;DR

The mainnet hotfix (PR #614) clears sticky effective-balance units only when a legacy SSV cluster is **fully emptied** (`validatorCount == 0`). If an owner removes only **some** validators, `clusterEB.vUnits` is left unchanged. Migrating that cluster then credits operators/DAO with **too much** deviation relative to the remaining validator count. Operators can withdraw the excess as ETH earnings from the **shared** contract balance.

---

## Title

**Incomplete #614 hotfix: SSV partial validator remove leaves sticky EB; migrateClusterToETH overstates operator/DAO deviation for remaining validators on live modules**

---

## Summary

PR #614 / mainnet module hotfix (2026-05-06) correctly clears sticky `clusterEB.vUnits` when a legacy SSV cluster reaches `validatorCount == 0`, and zeroes deviation on empty migrate. It does **not** scale sticky vUnits when only some validators are removed. A cluster with high explicit EB for N validators can remove k of N, keep full sticky vUnits, then `migrateClusterToETH` injects `sticky − remaining×10_000` as deviation — overstating each live operator’s `operatorEthVUnits` and `daoTotalEthVUnits` versus honest scaled EB. Operators accrue and withdraw excess ETH from the shared proxy. Unprivileged path: register private operators, own an unmigrated multi-validator SSV cluster, set EB, partial remove, migrate, withdraw. **Still present on live** Clusters/Validators modules (hotfix bytecode).

---

## Why this is not the closed empty-cluster finding

| Closed empty finding (#614 scope) | This residual |
|-----------------------------------|---------------|
| After remove: `validatorCount == 0` | After remove: **`validatorCount ≥ 1`** |
| Zero-collateral empty migrate | Migrate with remaining validators + collateral |
| Fixed: clear vUnits on empty; zero before deviation inject | **Open:** SSV remove only clears vUnits when count hits 0 |
| Regression tests focus on zero-validator / empty migrate | Regression suite expects deviation at **vCount = 1** for explicit EB (correct when EB is true) — it does **not** scale stale sticky after partial remove |

PR #614 order-regression test documents that the migrate guard **does not** zero vUnits when `vCount == 1`. That is correct for an accurate EB. The issue is **stale sticky EB** after partial remove without scaling or refresh.

---

## Vulnerability details

### What #614 fixed (agreed)

```solidity
// SSVValidators — VERSION_SSV, only when fully empty
if (cluster.validatorCount == 0) {
    seb.clusterEB[hashedCluster].vUnits = 0;
}

// migrateClusterToETH
if (cluster.validatorCount == 0 && vUnitsCluster > 0) {
    ebSnapshot.vUnits = 0;
    vUnitsCluster = 0;
}
```

### What remains

On VERSION_SSV, partial remove does not reduce sticky `vUnits` by `validatorsRemoved × BPS_DENOMINATOR` (ETH remove path adjusts baseline/deviation differently). The migrate guard only runs when `validatorCount == 0`.

### Root cause chain

| Step | Behavior | Where |
|------|----------|--------|
| 1 | Explicit EB on SSV is snapshot-only | `updateClusterBalance` (SSV branch) |
| 2 | Partial SSV remove does not scale sticky vUnits | `SSVValidators` VERSION_SSV — clear only if `vc == 0` |
| 3 | Migrate zeros sticky only if `vc == 0` | `migrateClusterToETH` (post-#614) |
| 4 | `deviation = sticky − vc×BPS` is too large | same |
| 5 | Fee accrual + `withdrawAllOperatorEarnings` | shared proxy ETH |

### Attack path

1. Unmigrated SSV cluster with ≥2 validators; attacker owns the operators (permissionless private operators + whitelist).  
2. Commit oracle root and `updateClusterBalance` with high explicit EB while still SSV.  
3. `bulkRemoveValidator` removes one or more keys; sticky `vUnits` unchanged.  
4. `migrateClusterToETH` with remaining validators and sufficient `msg.value`.  
5. Advance blocks; `withdrawAllOperatorEarnings` — excess vs honest EB is paid from shared proxy float (other users’ deposits).

### Live modules (mainnet)

- SSVClusters: `0x3611D36A7C052211D6f3B1a39326ad38A02832B4`  
- SSVValidators: `0x9122Fded65Ed6b562243efDC9E55ff0bEF5E7499`  

Runtime codehashes match the published hotfix deployment attestation.

### Mainnet population

Event reconstruction + on-chain `getClusterAssetType`:

| Metric | Value |
|--------|------:|
| `ClusterMigratedToETH` events (decoded) | 335 |
| Unmigrated clusters with last-event **vc ≥ 2** and asset type **SSV** | **11** |

So multi-validator legacy SSV clusters still exist. (Explicit high EB is attacker-settable via the normal oracle/`updateClusterBalance` path while the cluster remains SSV.)

### Economics (conservative)

Default operator ETH fee, 4 operators, ~7 days of blocks:

| Geometry | Approx committee excess |
|----------|-------------------------|
| 2 validators @ 64 ETH, leave 1 | ~0.0007 ETH |
| 2 validators @ MAX 2048 ETH, leave 1 | ~0.023 ETH |

Overcharge ratio on effective units is structural (**2×–N×**). Absolute ETH at default fees is modest → **Medium**, not High.

---

## Proof of Concept

See `POC.md` and the two Hardhat test files in this gist.

**Suite A** — integration tests: partial sticky → overstated deviation; controls (honest rescale; zero sticky); multi-operator scaling; full end-to-end with real upgrade, real oracle root, and production `withdrawAllOperatorEarnings`.

**Suite B** — same paths against **live mainnet hotfix bytecode** (`hardhat_setCode`): empty path yields zero phantom earnings; partial path still overcharges ~2×.

```bash
git clone https://github.com/ssvlabs/ssv-network.git && cd ssv-network
git checkout v2.0.0 && npm ci
mkdir -p test/integration/audit
cp sec-ssv-05-sticky-eb-phantom-vunits.test.ts test/integration/audit/
cp sec-ssv-05-partial-live-hotfix-bytecode.test.ts test/integration/audit/

NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts
```

---

## Impact

| Claim | Mapping |
|-------|---------|
| Overstated operator earnings from shared float | Medium — theft of unclaimed yield / fee overcharge |
| Inflated network fee units (`daoTotalEthVUnits`) | Same Medium economic impact |

**Not claimed:** empty sticky High (fixed; prior knowledge); direct Critical principal theft; unbounded mint.

---

## Recommended fix

1. On SSV **partial** remove: scale `clusterEB.vUnits` with remaining validators (or floor to `vc × BPS` and drop excess).  
2. On migrate: require vUnits consistent with `vc` (e.g. within `[vc×BPS, vc×BPS×(MAX_EB/32)]`) or force rescale.  
3. Prefer parity with ETH remove accounting when explicit EB is set.

---

## References

- PR #614: https://github.com/ssvlabs/ssv-network/pull/614  
- Proxy: https://etherscan.io/address/0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1  
- Immunefi program: https://immunefi.com/bug-bounty/ssvnetwork/scope/  
