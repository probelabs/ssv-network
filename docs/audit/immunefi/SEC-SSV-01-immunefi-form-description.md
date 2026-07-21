# SEC-SSV-01 — Immunefi form description

**Title (suggested):** Incomplete UPGRADE_TIMESTAMP guard on executeOperatorFee allows max-band fee activation without increase-limit

**Impact(s):** Griefing; Temporary freezing of funds (via liquidation pressure)

**Severity:** Medium

---

## Brief/Intro

`executeOperatorFee` only rejects legacy fee requests when `approvalBeginTime <= UPGRADE_TIMESTAMP` and never re-checks `FeeExceedsIncreaseLimit` (enforced only on `declareOperatorFee`). An operator owner with a still-open request whose begin time is after the upgrade timestamp can execute a fee raw up to the absolute governance maximum—about a **43,022×** jump from min fee—spiking cluster burn rates and risking mass undercollateralization and liquidations. Absolute min/max still clamp the fee (not unbounded mint); live impact depends on whether such pending requests still exist.

---

## Vulnerability Details

### Root cause

Post-v2 fee changes are two-step: **declare** then **execute**.

| Check | `declareOperatorFee` | `executeOperatorFee` |
|-------|----------------------|----------------------|
| `FeeExceedsIncreaseLimit` | **Yes** (L131–133) | **No** |
| Absolute min/max | Yes | Yes |
| Legacy upgrade guard | N/A | Only `beginTime <= UPGRADE_TIMESTAMP` |

```solidity
// executeOperatorFee
if (feeChangeRequest.approvalBeginTime <= UPGRADE_TIMESTAMP) {
    revert LegacyOperatorFeeDeclarationInvalid();
}
// timeframe + FeeTooHigh / FeeTooLow only
// NO FeeExceedsIncreaseLimit
operator.ethFee = PackedETH.wrap(feeChangeRequest.fee);
```

Pre-upgrade requests used SSV packing scale; post-upgrade execute treats the raw word as PackedETH. Combined with a future `approvalBeginTime` (set at declare as `now + declarePeriod`), in-flight windows that straddle cutover can remain executable after upgrade.

Mainnet `upgradeTimestamp` pin: `1776672000` (2026-04-20) in `deployments/mainnet/config.json`.

### Attack path

1. Operator has (or had) a stored `OperatorFeeChangeRequest` with `approvalBeginTime > UPGRADE_TIMESTAMP` and fee in absolute band (including max).
2. Owner waits until `block.timestamp ∈ [begin, end]`.
3. Calls `executeOperatorFee(operatorId)`.
4. `ethFee` becomes the request fee (can be max).
5. Clusters using that operator settle at the new burn rate → liquidations if undercollateralized.

### PoC

Harness injects the fee request via upstream `mockSetOperatorFeeChangeRequest` (models residual/in-flight storage; pure declare of 5×/max still reverts on increase limit).

```bash
# copy sec-ssv-01-upgrade-fee-guard.test.ts → test/integration/audit/
npx hardhat test test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts
# Expected: 4 passing
```

Secret gist: https://gist.github.com/buger/871baf4cb5bdda361ab29d5edc8872f6

---

## Impact Details

### Selected impacts (in scope)

| Selection | Why |
|-----------|-----|
| **Griefing** | Forced liquidation pressure / economic harm without free mint |
| **Temporary freezing of funds** (secondary) | Undercollateralized clusters liquidated or forced top-ups during fee spike |

**Not claimed:** Critical free mint; admin-only path (operator owner only).

### Scale

| Metric | Value |
|--------|-------|
| Min → max fee jump | ~**43,022×** (`MAXIMUM_OPERATORS_FEE / MINIMAL_OPERATOR_ETH_FEE`) |
| Losers | Cluster owners (ETH collateral via liquidation economics) |
| Caps | Absolute min/max still apply |

### Live caveat

If mainnet `operatorFeeChangeRequests` map is empty for all operators, **current** exploitability is low/historical; the **code defect** remains Medium design debt for this and future upgrades that reuse the same guard.

### Severity

**Medium** — material, unprivileged operator path with bounded but extreme fee band activation.

---

## References

- `contracts/modules/SSVOperators.sol` — `declareOperatorFee`, `executeOperatorFee`
- `deployments/mainnet/config.json` — `upgradeTimestamp`
- `test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts`
- Gist: https://gist.github.com/buger/871baf4cb5bdda361ab29d5edc8872f6
- Scope: https://immunefi.com/bug-bounty/ssvnetwork/scope/
- Asset: SSV Network `0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1`
