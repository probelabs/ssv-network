# SEC-SSV-03 — Immunefi form description

**Title (suggested):** Empty ETH-cluster remove zeros explicit EB; re-register undercharges fees up to 64× until oracle restores EB

**Impact(s):** Griefing (theft of service / fee underpayment)

**Severity:** Medium

**Known-issue check:** Quantstamp residual **SSV-4** may be team-accepted — confirm Immunefi exclusions before submit.

---

## Brief/Intro

When an ETH cluster has an explicit effective-balance snapshot and the owner removes all validators, the ETH remove path sets `clusterEB.vUnits = 0`. Re-registration only restores the snapshot if `vUnits > 0`, so the cluster stays on the **implicit 32 ETH/validator** baseline. Until oracle/`updateClusterBalance` restores true EB, operator and network fee burn (and liquidation thresholds) use the low implicit units—up to **64×** undercharge at MAX_EB (2048 vs 32 ETH per validator). Unprivileged **cluster owner**; losers are operators and network fee recipients (not free principal mint).

---

## Vulnerability Details

### Root cause

**1. Explicit EB set** via `updateClusterBalance` → `clusterEB.vUnits > 0`.

**2. ETH empty remove zeros EB** (and cleans deviation):

```solidity
// SSVValidators._bulkRemoveValidator VERSION_ETH, when validatorCount hits 0
if (cluster.validatorCount == 0) {
    // ... subtract remaining deviation from operators/DAO ...
    ebSnapshot.vUnits = 0;
}
```

**3. Re-register only bumps snapshot if already explicit:**

```solidity
if (ebSnapshot.vUnits > 0) {
    ebSnapshot.vUnits += uint64(validatorsLength) * BPS_DENOMINATOR;
}
// if vUnits == 0: stays implicit
```

**4. Fees and liquidations use `getVUnits`:**

```solidity
// ClusterLib.getVUnits
if (vUnits == 0) {
    return uint64(validatorCount) * BPS_DENOMINATOR; // 32 ETH/val baseline
}
return vUnits;
```

### Attack path

1. Cluster has high explicit EB (e.g. max 2048 ETH/val).
2. Owner `bulkRemoveValidator` all keys → `vUnits = 0`.
3. Owner re-registers validators.
4. Until EB restored: pay baseline burn; face baseline liquidation threshold.
5. Optional repeat after each oracle restore (ops cost).

### Contrast with SEC-SSV-05

ETH empty **zeros** EB → undercharge. SSV empty **leaves sticky** EB → phantom over-credit on migrate (separate High report).

### PoC

Uses **production** `updateClusterBalance` (with harness `mockSetEBRoot` for roots—upstream), not mock-only vUnits.

```bash
# copy sec-ssv-03-eb-reset-fee-undercharge.test.ts → test/integration/audit/
npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
# Expected: 5 passing
```

Secret gist: https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8

---

## Impact Details

### Selected impacts (in scope)

| Selection | Why |
|-----------|-----|
| **Griefing** | Fee underpayment / theft of service; dual softer liquidation threshold |

**Not claimed:** Direct principal theft; Critical insolvency.

### Scale

| Metric | Value |
|--------|-------|
| MAX_EB / DEFAULT | 2048 / 32 = **64×** fee undercharge |
| Dual effect | Lower burn **and** softer `isLiquidatableWithEB` threshold |
| Window | Oracle lag (mainnet `minBlocksBetweenUpdates=0` → limited by root include latency) |
| Losers | Operators + network fee recipients |

### Severity

**Medium** — unprivileged, material, bounded by oracle restore and ops cost. Check SSV-4 known-issue list.

---

## References

- `contracts/modules/SSVValidators.sol` — ETH empty remove + registration EB bump  
- `contracts/libraries/ClusterLib.sol` — `getVUnits`, `updateBalanceWithEB`, `isLiquidatableWithEB`  
- `test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts` (**6 tests**, includes PRODUCTION E2E)  
- Gist: https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8  
- Package quality bar: `docs/audit/immunefi/PACKAGE-QUALITY-BAR.md`  
- Scope: https://immunefi.com/bug-bounty/ssvnetwork/scope/  
- Asset: SSV Network `0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1`
