# Medium / High confidence report (100% on mechanism)

**Date:** 2026-07-10  
**Scope:** SEC-SSV-01, SEC-SSV-03 (Medium), SEC-SSV-05 (High)  
**Command (all green):**

```bash
npx hardhat test \
  test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts \
  test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```

**Result:** **14/14 passing** (after confidence drain test on 05).

---

## Confidence legend

| Level | Meaning |
|-------|---------|
| **MECHANISM 100%** | Source path + automated reproducer; bug *exists* as described |
| **LIVE IMPACT** | Whether mainnet is exploitable *today* (population / windows) |
| **SEVERITY** | Immunefi-class label under stated attacker model |

We require **MECHANISM 100%** for every Med/High. LIVE IMPACT may be conditional; that is stated explicitly, not hidden.

---

## SEC-SSV-01 — Medium

| Gate | Verdict |
|------|---------|
| **MECHANISM** | **100%** |
| **SEVERITY** | **Medium** (correct) |
| **LIVE IMPACT** | **Conditional** — needs still-open fee request window / pending map |

### Why mechanism is certain

1. **Guard is incomplete by construction** (`SSVOperators.executeOperatorFee`):
   - Rejects only `approvalBeginTime <= UPGRADE_TIMESTAMP`
   - Does **not** re-check `FeeExceedsIncreaseLimit` (only on `declareOperatorFee`)
   - Does **not** version-stamp the fee word (pre-upgrade SSV packing vs post-upgrade ETH packing)
2. **Absolute min/max still apply** at execute → not unbounded mint; band is still huge (min→max ≈ **43,022×** with mainnet constants).
3. **Tests (4/4)** pin:
   - Guard *works* for `beginTime <= upgrade`
   - Guard *misses* for `beginTime > upgrade` → execute succeeds
   - Declare rejects 5× / min→max; mock-injected request + execute **accepts** same fee (increase-limit gap)
   - Worst-case min→max execute succeeds

### Attacker model

Operator owner with a fee request already in storage whose `approvalBeginTime > UPGRADE_TIMESTAMP` (in-flight pre-upgrade declaration, delayed upgrade, or any path that stores a request without declare-time ETH checks).

### What is *not* claimed

- That mainnet **currently** has non-empty `operatorFeeChangeRequests` (must check on-chain before Immunefi submit).
- Critical free mint (clamped by `operatorMaxFee`).

### If pending map is empty today

Demote **live risk** to Low residual for the *next* upgrade; the **code defect** remains Medium design debt.

**KI:** `proof/known-issues/SEC-SSV-01.yaml`

---

## SEC-SSV-03 — Medium

| Gate | Verdict |
|------|---------|
| **MECHANISM** | **100%** |
| **SEVERITY** | **Medium** (correct) |
| **LIVE IMPACT** | **Yes on ETH path** whenever oracle lag exists after empty+re-register |

### Why mechanism is certain

1. **ETH empty remove** zeros `ebSnapshot.vUnits` after cleaning deviation (`SSVValidators` VERSION_ETH branch).
2. **Re-register** only bumps snapshot when `vUnits > 0`; if zero, stays **implicit**.
3. **`getVUnits`** returns `validatorCount × BPS` when snapshot is 0 (= 32 ETH/val baseline).
4. **Fee burn + liquidatable checks** both use `getVUnits` → dual undercharge + softer liquidation threshold.
5. **Tests (5/5)** use **production** `updateClusterBalance` (not mock-only vUnits):
   - Empty remove clears explicit EB
   - Re-register stays implicit
   - Fee burn undercharges vs preserved high EB
   - **MAX_EB 2048 vs 32 → ~64×** undercharge
   - Liquidation threshold uses low implicit vUnits after reset

### Attacker model

Unprivileged **cluster owner** (ops cost of empty+re-register). Losers: operators + network fee (theft of service), not free principal mint.

### Caveats (do not weaken mechanism)

- Team-accepted Quantstamp residual **SSV-4** — Immunefi may list as known; **code still does this**.
- Window = oracle lag; `minBlocksBetweenUpdates=0` on mainnet so restore is fast once leaf is committed.

**KI:** `proof/known-issues/SEC-SSV-03.yaml`

---

## SEC-SSV-05 — High

| Gate | Verdict |
|------|---------|
| **MECHANISM** | **100%** |
| **SEVERITY** | **High** (primary). Not “High/Medium depending on honesty.” |
| **LIVE IMPACT** | **Yes on SSV→ETH migration surface** for clusters with sticky explicit EB |

### Attacker models (clarified)

Full write-up: **`docs/audit/sec-ssv-05-attacker-models.md`**.

| Scenario | Who owns operators in attack cluster? | Outcome | Role in rating |
|----------|----------------------------------------|---------|----------------|
| **A (primary)** | Attacker (`registerOperator` is public) | Attacker withdraws phantom fees from **shared** ETH pool → theft | **Filed High** |
| **B (residual)** | Third-party / “honest” ops | Windfall to those ops; owner may get partial network-fee share; victims still insolvent | Medium-*class residual only* — **does not demote A** |

**Why we do not “assume honest operators” for severity:** the attacker is free to pick Scenario A. Victims need not share the attacker’s operators; only the proxy’s ETH balance is shared.

### Why mechanism is certain (source)

| Step | Code fact |
|------|-----------|
| SSV `updateClusterBalance` | Only `_updateEBSnapshot` — no operator/DAO deviation yet |
| SSV `bulkRemove` | **Never touches** `clusterEB` (ETH path does clear on empty) |
| `isLiquidatableWithEB` | `validatorCount == 0` → **false** → `migrate{value:0}` OK |
| `migrateClusterToETH` | `baseline = vc×BPS`; if `vc==0` and `vUnits>0`, **full vUnits** added to `daoTotalEthVUnits` + each live `operatorEthVUnits` |
| Operator accrual | `effectiveVUnits = deviation + ethValidatorCount×BPS` — deviation alone accrues |
| ETH out | `withdrawAllOperatorEarnings` → `CoreLib.transferBalance` from **shared** contract balance |

### Why High stands

1. Scenario A is fully unprivileged end-to-end.
2. Phantom claimables with no matching attacker collateral.
3. **Proven shared-pool drain** (CONFIDENCE test): victim ETH → attacker withdraw.
4. Permanent until attacker self-liquidates; no third-party liquidate at `vc==0`.

Opposite of SEC-SSV-03 (ETH empty **zeros** EB → undercharge).

### What is *not* claimed

- Critical unrestricted TVL drain with no SSV/EB/migrate preconditions.
- That pure ETH-native post-upgrade clusters hit this path.

### Tests (5/5)

1. Sticky EB after SSV empty remove  
2. Zero-value empty migrate accepted  
3. Full sticky → DAO + operator deviation  
4. MAX_EB phantom accrual without cluster collateral  
5. **CONFIDENCE:** victim-funded shared ETH withdrawn by attacker  

**KI:** `proof/known-issues/SEC-SSV-05.yaml`

---

## Summary table

| ID | Sev | Mechanism | Live impact | Shared-pool / user-fund path | Reproducer |
|----|-----|-----------|-------------|------------------------------|------------|
| SEC-SSV-01 | Medium | **100%** | Conditional (pending fee map) | Liquidation cascade if max fee activates | 4 tests |
| SEC-SSV-03 | Medium | **100%** | Yes (oracle lag) | Fee underpayment (service), not principal mint | 5 tests |
| SEC-SSV-05 | **High** | **100%** | Yes (SSV migrate surface) | **Yes — proven ETH drain from victim float** | 5 tests |

### Final statement

All three Med/High findings are **source-true and test-backed**. Severity labels hold under the attacker models above. The only honesty gap left is **SEC-SSV-01 live pending-request population** (check chain before claim) and **SEC-SSV-03 Immunefi known-issue list (SSV-4)** — neither is a mechanism false positive.
