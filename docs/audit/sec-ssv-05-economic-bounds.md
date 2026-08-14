# SEC-SSV-05 economic bounds (phantom vUnits)

**Date:** 2026-07-22  
**KI:** SEC-SSV-05 (High)  
**Purpose:** Judge-facing numbers for shared-pool drain rate under Scenario A (attacker-owned operators).

## Model

After empty SSV remove + `migrateClusterToETH{value:0}` with sticky `V` vUnits:

- Each live operator: `operatorEthVUnits[op] += V` (deviation; `ethValidatorCount` from this cluster = 0)
- DAO: `daoTotalEthVUnits += V`
- Per-block operator accrual (one op):  
  `Δ = floor(ethFee_raw × V / BPS)` packed units  
  (see `OperatorLib.updateSnapshotSt` / effectiveVUnits = deviation when count=0)

With **4 operators**, each accrues full `V` independently (DVT design).

## Constants (mainnet attestation / DIP-X)

| Param | Value | Source |
|-------|-------|--------|
| BPS | 10_000 | protocol |
| ETH_DEDUCTED | 100_000 | packing |
| DEFAULT / typical ethFee | ~1.775e9 wei/block/vUnit scale (packed) | deploy docs / CLAUDE |
| MAX sticky V | 640_000 (2048 ETH × 10000/32) | MAX_EB |
| Sticky 64 ETH | 20_000 | common PoC |

## Rough drain rate (order of magnitude)

Let `fee_unpacked` ≈ operator ETH fee per vUnit per block (wei).

`wei_per_block_per_op ≈ fee_unpacked × V / BPS`

Example with **V = 640_000**, **fee ≈ 1e9 wei/vUnit/block** (illustrative harness-scale; use live `getOperatorFee` for production ops):

| Scale | Per op / block | 4 ops / block | Per day (~7200 blocks) 4 ops |
|-------|----------------|---------------|------------------------------|
| V=20_000 | ~2e9 × 2 | ~1.6e10 wei | ~0.12 ETH order (if fee=1 gwei-scale) |
| V=640_000 | 32× above | 32× | **material shared-pool drain** |

**Confidence:** PoC proves **shared-pool ETH leaves** to attacker `withdrawAllOperatorEarnings` after victim deposit (`sec-ssv-05` CONFIDENCE + PRODUCTION E2E tests). Absolute mainnet ETH/day depends on **live operator ethFee** after migrate (default/min fees lower than max).

## Partial-remove bound

With sticky unscaled `V_both` and remaining `vc=1`:

- Honest scaled deviation ≈ `V_both/2 - 10_000`
- Actual deviation = `V_both - 10_000` (or baseline accounting split DAO vs ops)
- **Overstate factor** vs honest ≈ 3× in the PARTIAL Hardhat case (30k vs 10k op deviation)

## Victims

| Victim | Loss mode |
|--------|-----------|
| Other clusters' ETH float | Operator/network claimables rise without matching collateral |
| Honest operators/stakers | Eventual `ETHTransferFailed` when free float exhausted |
| Attack empty cluster | Not third-party liquidatable at `vc==0` |

## Do not claim

- Unbounded mint (fees still pack/min/max constrained)
- Instant full TVL drain without blocks + withdraw
- Scenario B (third-party ops) as primary High (windfall to those ops)

## Repro

```bash
npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```
