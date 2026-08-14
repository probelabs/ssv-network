# SEC-SSV-05 PARTIAL — Immunefi form description

**Title (suggested):** Incomplete #614 hotfix — SSV partial remove leaves sticky EB; migrate overstates operator/DAO vUnits on live modules

**Impact(s):** Theft of unclaimed yield (fee overcharge); Griefing

**Severity:** Medium (not High — empty path already fixed)

**Not a refile:** Closed empty sticky High was prior knowledge of PR #614. This report is the **incomplete-fix residual** when `validatorCount > 0`.

---

## Brief/Intro

PR #614 / mainnet Clusters+Validators hotfix clears sticky effective-balance units only when a legacy SSV cluster is **fully emptied** (`validatorCount == 0`). If the owner removes only **some** validators, `clusterEB.vUnits` is not scaled. Migrating that cluster then injects `stickyVUnits − remaining×10_000` as deviation into every live operator and the DAO — **more** than honest EB for the remaining set. Operators accrue and withdraw excess ETH from the shared network proxy. This path is **still present on live module bytecode** (hotfix codehash). Unprivileged attacker: private operators + unmigrated multi-validator SSV cluster + explicit EB + partial remove + migrate + `withdrawAllOperatorEarnings`.

---

## Vulnerability Details

### What #614 fixed (agree)

```solidity
// SSVValidators VERSION_SSV — only on full empty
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

SSV partial remove does not subtract `validatorsRemoved × BPS` from sticky snapshot (unlike ETH path baseline handling). Migrate guard does not fire when `vc ≥ 1`. Team regression test explicitly expects deviation inject at **vCount=1** for explicit EB — correct when EB is true; **incorrect when sticky is stale** after partial remove without refresh.

### Attack path

1. Pre-v2 or remaining SSV cluster with ≥2 validators; attacker owns operators (private + whitelist self).
2. `updateClusterBalance` sets high explicit EB (oracle root).
3. `bulkRemoveValidator` removes one (or more) keys; sticky vUnits unchanged.
4. `migrateClusterToETH` with remaining validators + sufficient `msg.value`.
5. Mine; `withdrawAllOperatorEarnings` — excess vs honest scaled EB comes from shared proxy float.

### Live population (mainnet scan)

Event reconstruction + `getClusterAssetType` (see `sec-ssv-05-partial-population.json`):

- **11** unmigrated **VERSION_SSV** clusters with last-event `validatorCount ≥ 2` in the scanned window (sample owners listed in artifact).
- Supports operational residual realism — not lab-only.

### Economics (honest)

At default operator ETH fee, 4-operator committee, 7 days:

| Geometry | Approx committee excess |
|----------|-------------------------|
| 2×64 ETH leave 1 | ~0.0007 ETH |
| 2×MAX_EB leave 1 | ~0.023 ETH |

Structural **2×–N×** unit overcharge; absolute default-fee impact is **Medium borderline** — do not claim empty-path High.

### Proof

Hardhat suites (mechanism + ADHD CONTROL/CONTRAPOSITIVE/ECONOMIC + PRODUCTION E2E PARTIAL + live bytecode CONTROL/PARTIAL). See form PoC field / secret gist.

### Fix

Scale or floor sticky vUnits on every SSV remove when explicit EB is set; or require consistent vUnits on migrate.

---

## References

- Report: `docs/audit/immunefi/SEC-SSV-05-PARTIAL-immunefi-report.md`
- ADHD: `docs/audit/ADHD-partial-confidence.md`
- Population: `docs/audit/freeze/top10-evidence/sec-ssv-05-partial-population.json`
- Economics: `docs/audit/freeze/top10-evidence/sec-ssv-05-partial-economic-pin.json`
- PR #614: https://github.com/ssvlabs/ssv-network/pull/614
