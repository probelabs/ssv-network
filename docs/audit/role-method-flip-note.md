# Role: method-flip (light) — fee / EB analytical bounds

**Date:** 2026-07-21  
**Scope:** Bound-proving surface for operator ETH fees and effective-balance (vUnits) after creative waves returned null Med+ beyond SEC-SSV-01..05  
**Mode:** Light — document existing analytical bounds + test anchors; no new Halmos campaign (see `role-foundry-halmos-audit` SKIP)

## Invariants (what an attacker would have to break)

1. **Operator ETH fee band:**  
   `MINIMAL_OPERATOR_ETH_FEE ≤ fee ≤ MAXIMUM_OPERATORS_FEE` (packed alignment to `ETH_DEDUCTED_DIGITS`), and declare-time  
   `newFee ≤ ceil(currentFee * (BPS + operatorMaxFeeIncrease) / BPS)` (`FeeExceedsIncreaseLimit`).
2. **EB → vUnits ceiling bound:**  
   `vUnits = ceil(effectiveBalanceETH * BPS_DENOMINATOR / 32)` with  
   `DEFAULT_EB = 32 ETH` → `10_000 vUnits/validator`,  
   `MAX_EB_PER_VALIDATOR = 2048 ETH` → at most **64×** baseline per validator  
   (`2048/32 = 64`; `vUnits ≤ validatorCount * BPS * 64` under protocol EB caps).
3. **Fee burn extract upper bound (honest path):**  
   Per-block operator burn units ≈ `ethFee_raw * effectiveVUnits / BPS`; total fees unpack via `* ETH_DEDUCTED_DIGITS`.  
   Under (1)+(2), extractable mispricing from fee band alone is bounded by governance max fee × max vUnits — not unbounded mint.
4. **Empty-supply reward:** when `cSSV totalSupply == 0`, `accEthPerShare` does not advance (orphan watermark) — **SEC-SSV-02** (Low, known); not a free mint.

## Analytical bounds (closed form)

| Symbol | Definition | Bound source |
|--------|------------|--------------|
| `f_min` | min operator ETH fee (wei/vUnit/block packed scale) | `MINIMAL_OPERATOR_ETH_FEE` (~1.7788e9 wei) |
| `f_max` | max operator ETH fee | `MAXIMUM_OPERATORS_FEE` (~7.652865e13 wei) |
| `Δ_inc` | max declare increase | `operatorMaxFeeIncrease` BPS over current fee |
| `v_i` | implicit vUnits | `vc * 10_000` |
| `v_e` | explicit vUnits | `ceil(EB_eth * 10_000 / 32)` |
| `v_max` | max explicit | `vc * ceil(2048 * 10_000 / 32) = vc * 640_000` |
| fee undercharge ratio (SEC-SSV-03) | after EB reset | `v_e / v_i ≤ 64` until oracle re-report |
| phantom inject (SEC-SSV-05) | sticky `vUnits` on empty SSV→ETH migrate | full sticky `v_e` as deviation (unfunded) — **confirmed KI** |

**coding_extract outside known KIs:** for honest non-sticky paths with fees in band and EB in `[32, 2048]` ETH/validator, protocol-favoring floor rounding and dual watermarks keep user extract via pure arithmetic at dust (≤ packing digits). Residual Med+ extract paths are the filed KIs (01 fee-window, 03 reset undercharge, 05 phantom vUnits), not open unbounded formulas.

## Existing grid / bound evidence (do not re-invent)

| Surface | Tests / vectors | Status |
|---------|-----------------|--------|
| Fee min/max / increase limit | `test/unit/SSVOperators/declareOperatorFee.test.ts`, `executeOperatorFee.test.ts`, `reduceOperatorFee.test.ts` | Pass |
| Packing precision | `test/unit/packedLib.test.ts` (MaxPrecision, max uint64) | Pass |
| Governance / EB boundaries | `test/sanity/precision-governance-boundaries.test.ts`, `vunits-cluster-size-matrix.test.ts` | Pass |
| Fee campaign | vector `V-0PS1-semi-trusted-fee-bounds` **closed-null** (SEC-SSV-01 residual only) | Closed |
| Fixed-point scale | vector `V-SSV-FIXED-POINT-SCALE` **closed-ki** → SEC-SSV-01 | Closed |
| Sticky EB empty | vector `V-SSV-sticky-eb-empty` **closed-ki** → SEC-SSV-03/05 | Closed |
| Empty cSSV rewards | vector `V-STK-REWARD-INDEX` **closed-ki** → SEC-SSV-02 | Closed |
| Echidna (optional formal) | `SSVOperatorFeeGovEchidna.sol`, `SSVEBProofEchidna.sol`, `SSVAccountingEchidna.sol` | Present; not re-run this pass |

## Method-flip decision

- **No NEW KnownIssue** from bound violation beyond SEC-SSV-01..05.  
- Bounds **hold** on honest paths; violations that extract value are already packaged as KIs with reproducers.  
- Full 60+ combinatorial grid-sweep + Halmos lemmas **not** executed this pass (light mode; Halmos not installed — see foundry-halmos SKIP). Evidence sufficiency rests on existing unit/sanity matrices + closed P0 vectors + KI reproducers.

## Exit

```
proof audit --check unresearched_p0_vectors --check vector_campaign_hygiene
```

Fee/EB P0 vectors closed; method-flip light complete.
