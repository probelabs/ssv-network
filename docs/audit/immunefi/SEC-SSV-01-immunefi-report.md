# Immunefi Report — SEC-SSV-01

**Program:** [SSV Network](https://immunefi.com/bug-bounty/ssvnetwork/)  
**Internal ID:** SEC-SSV-01  
**Recommended severity:** **Medium**  
**Impact titles:** Griefing; Temporary freezing of funds (via liquidation pressure)  
**Primacy of Impact:** Yes  
**Status:** Ready to submit after mainnet pending-fee-map precheck  

---

## 1. Title (submit as-is)

**Incomplete `UPGRADE_TIMESTAMP` guard on `executeOperatorFee` allows in-flight fee requests to activate max-band ETH fees without increase-limit checks**

---

## 2. Summary (≤5 sentences)

`executeOperatorFee` only rejects legacy fee requests when `approvalBeginTime <= UPGRADE_TIMESTAMP`. It does **not** re-check `FeeExceedsIncreaseLimit` (enforced only on `declareOperatorFee`) and does not version-stamp pre-upgrade fee words (SSV packing vs ETH packing). An operator owner with a still-open request whose `beginTime > UPGRADE_TIMESTAMP` can execute a fee raw up to **absolute `operatorMaxFee`**, enabling ~**43,022×** min→max burn jumps. Dependent clusters face sudden undercollateralization and liquidations. Absolute min/max still clamp the fee (not unbounded mint).

---

## 3. Vulnerability details

### Root cause

| Check | `declareOperatorFee` | `executeOperatorFee` |
|-------|----------------------|----------------------|
| Increase limit (`FeeExceedsIncreaseLimit`) | **Yes** | **No** |
| Absolute min/max | Yes | Yes |
| Legacy guard | N/A (post-upgrade path) | Only `beginTime <= UPGRADE_TIMESTAMP` |

```solidity
// executeOperatorFee — incomplete legacy guard
if (feeChangeRequest.approvalBeginTime <= UPGRADE_TIMESTAMP) {
    revert LegacyOperatorFeeDeclarationInvalid();
}
// ... timeframe + FeeTooHigh/FeeTooLow ...
// NO FeeExceedsIncreaseLimit
operator.ethFee = PackedETH.wrap(feeChangeRequest.fee);
```

Pre-upgrade requests used SSV scale (`DEDUCTED_DIGITS=1e7`); post-upgrade interpret the raw word as ETH (`ETH_DEDUCTED_DIGITS=1e5`). Combined with the weak timestamp guard, in-flight windows that straddle cutover remain executable.

### Affected code

- `contracts/modules/SSVOperators.sol` — `executeOperatorFee`, `declareOperatorFee`
- `UPGRADE_TIMESTAMP` immutable (mainnet config `upgradeTimestamp=1776672000` / 2026-04-20)
- Fee packing: `SSVPackedLib` / `SSVCoreTypes`

### Attack path (actionable)

1. **Precheck mainnet:** scan `operatorFeeChangeRequests[id]` for non-zero `approvalBeginTime` with `beginTime > UPGRADE_TIMESTAMP` and window not expired. If empty → live residual may be historical only; still valid as upgrade-guard design defect.
2. Operator owner waits until `block.timestamp ∈ [begin, end]`.
3. Call `executeOperatorFee(operatorId)`.
4. `ethFee` becomes request fee (can be max packed fee).
5. All clusters using that operator burn at new rate on next settlement → mass liquidations if undercollateralized.

### Worst case numbers

| Constant | Approx value |
|----------|----------------|
| `MINIMAL_OPERATOR_ETH_FEE` | ~1.778e9 wei |
| `MAXIMUM_OPERATORS_FEE` / `operatorMaxFee` | ~7.65e13 wei |
| Jump | **~43,022×** |

---

## 4. Impact (Immunefi mapping)

| Claim | Mapping |
|-------|---------|
| Sudden fee spike → forced liquidations | **Medium — Griefing** / fund pressure on cluster owners |
| Temporary inability to keep clusters solvent without top-up | **Temporary freezing** (operational) |

**Not claimed:** Critical free mint; admin-only path (operator owner is unprivileged vs DAO).

---

## 5. Recommended fix (actionable)

1. **Upgrade initializer:** `delete` all `operatorFeeChangeRequests` (or migrate with version stamp).
2. **`executeOperatorFee`:** re-apply `maxAllowedFee` increase limit vs current `ethFee`.
3. **Generation stamp:** store request epoch/version at declare; reject pre-ETH generation on execute.
4. **Optional:** reject any request whose `[begin,end]` intersects `UPGRADE_TIMESTAMP`.

---

## 6. Proof of Concept

**Run (in ssv-network repo):**

```bash
npm install
npx hardhat test test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts
```

**Expected:** 4 passing tests — guard miss when `beginTime > upgrade`, increase-limit bypass vs declare, min→max execute.

**Private PoC gist:** see `docs/audit/immunefi/poc-gists/sec-ssv-01/` and gist URL after creation.

**Note:** PoC injects the fee request via harness mock (models in-flight / storage residual). Production path is any request that reaches storage without post-upgrade declare checks.

---

## 7. References

- KI: `proof/known-issues/SEC-SSV-01.yaml`
- Confidence: `docs/audit/med-high-confidence.md`
- Prior: `docs/audit/agent-upgrade-proxy.md`
