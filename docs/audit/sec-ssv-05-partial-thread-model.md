# Thread model — SEC-SSV-05 PARTIAL (incomplete #614 fix)

**Status:** Team impact rejection received (Immunefi / project response to leonidbugaev)  
**Date recorded:** 2026-08-14  
**Related:** SEC-SSV-05 · residual `R-sec-ssv-05-partial-live-open` · PR #614 · live hotfix 2026-05-06  

This document is the **project memory** for the PARTIAL sticky-EB thread. Do not re-litigate mechanism; do not refile the same impact claim without a **new root assumption** that breaks the team's deviation-only conservation argument.

---

## 1. Claim surface (what we reported)

| Layer | Claim |
|-------|--------|
| **Mechanism (agreed)** | On **legacy VERSION_SSV**, `updateClusterBalance` can write `clusterEB[hash].vUnits`. Partial `bulkRemoveValidator` does **not** scale `clusterEB.vUnits`. PR #614 / live hotfix clears sticky EB only when `validatorCount == 0`. After partial remove, `vUnits` is **stale/overstated** vs remaining validators. |
| **Migrate inject** | `migrateClusterToETH` sets `deviation = vUnitsCluster − validatorCount×BPS` and adds that deviation to `operatorEthVUnits` and `daoTotalEthVUnits`. Deviation is larger than remaining count warrants when sticky is unscaled. |
| **Impact (disputed → rejected by team)** | We framed overstated operator/DAO vUnits as **unfunded accrual** that can extract shared-pool ETH (other clusters' float) via `withdrawAllOperatorEarnings`. Empty path was High (zero collateral migrate); PARTIAL was Medium residual after empty was hotfixed. |

Empty-path High on **live** was already demoted: mainnet modules fixed 2026-05-06. PARTIAL was the remaining incomplete-fix novelty claim.

---

## 2. Team response (verbatim substance)

Source: project reply to **leonidbugaev** (Immunefi / triage thread). Key points:

### Mechanism — **accepted**

- On a legacy SSV cluster, `updateClusterBalance` writes `clusterEB[hashedCluster].vUnits` (`SSVClusters` / `_updateEBSnapshot`) → explicit EB while still SSV.
- VERSION_SSV partial-remove branch (`SSVValidators` `_bulkRemoveValidator`) does **not** scale `clusterEB.vUnits`; [PR #614](https://github.com/ssvlabs/ssv-network/pull/614) clears only when `validatorCount == 0` → after partial remove, `clusterEB.vUnits` is stale/overstated relative to remaining validators.
- `migrateClusterToETH` injects `deviation = vUnitsCluster − validatorCount×BPS` into both `operatorEthVUnits` and `daoTotalEthVUnits`, larger than remaining count warrants.

### Impact — **rejected** (deviation-only / self-funded model)

The system uses a **deviation-only** model in which the **same** inflated `clusterEB.vUnits` drives the **cluster's own fee debit**, so the overstatement is charged back to the attacker's cluster rather than extracted from the shared float:

| Book | Rate basis after PARTIAL migrate | Team conclusion |
|------|----------------------------------|-----------------|
| Operator earnings | `operatorEthVUnits + ethValidatorCount×BPS` (`OperatorLib.updateSnapshotSt`) = `deviation + remaining×BPS` = **S** (stale sticky) | Accrues on **S** |
| Cluster balance debit | `getVUnits` = `clusterEB.vUnits` = **S** (`ClusterLib.getVUnits` / `updateBalanceWithEB`) | Debited on **same S** |
| DAO / network fee | `daoTotalEthVUnits` grew by **S** at migrate; cluster network-fee debit also on **S** | Same basis |

**Invariant (team):** `operatorTotalVUnits == Σ clusterEB.vUnits` is preserved — every wei an operator accrues is matched by an equal debit from **that** cluster's balance.

**Migrate funding gate:** `migrateClusterToETH` runs `isLiquidatableWithEB`, which reads `getVUnits = clusterEB.vUnits = S`, so migrate **reverts unless the cluster is funded to the inflated S**. Attacker cannot underfund: they deposit collateral sized to **S**, earn back the **operator** portion of that same S-rate fee stream (break-even), and pay the **network-fee** portion to DAO / cSSV stakers — a **net loss**, not a gain.

**Shared pool / third parties:** No third party's deposits are touched. Inflating `daoTotalEthVUnits` **increases** (not dilutes) staker revenue, funded by the attacker.

**PoC reading:** Successful `withdrawAllOperatorEarnings` demonstrates **accrued earnings**, not extraction — it does **not** show the contract's total ETH balance dropping below the attacker's own net deposits.

### Team one-liner

> The overcharge ratio you measured is real but **self-inflicted**: it charges the attacker's own cluster, and the migrate liquidation check forces that cluster to be funded to the overstated vUnits.

---

## 3. Thread model (accounting picture)

```
                    sticky S = clusterEB.vUnits (unscaled after partial remove)
                                    │
         migrateClusterToETH        │
         ───────────────────────────┼───────────────────────────
         deviation = S − rem×BPS    │
         operatorEthVUnits += dev   │
         daoTotalEthVUnits  += S    │  (team: +S at migrate for network book)
         rem ethValidatorCount +=   │
                                    ▼
    ┌───────────────────────────────────────────────────────────┐
    │  Post-migrate fee period (team model)                     │
    │                                                           │
    │  Operator accrual rate  ∝  (dev + rem×BPS) = S            │
    │  Cluster burn rate      ∝  getVUnits = S                  │
    │  Network accrual        ∝  dao vUnits book including +S   │
    │  Network debit on cl.   ∝  S                              │
    │                                                           │
    │  ⇒ operator earnings funded by THIS cluster's balance     │
    │  ⇒ network fees funded by THIS cluster → DAO/stakers      │
    │  ⇒ attacker net ≤ 0 (pays network share; op side ≈ BE)    │
    └───────────────────────────────────────────────────────────┘

    migrate isLiquidatableWithEB(getVUnits=S) ⇒ collateral must cover S
    (empty path differed: vc==0 → isLiquidatable false → value:0 migrate;
     empty path LIVE-FIXED 2026-05-06 / #614 empty guard)
```

### Empty vs PARTIAL (do not collapse)

| Path | Collateral gate at migrate | Live empty fix | Team impact stance |
|------|----------------------------|----------------|--------------------|
| **Empty** (`vc→0`, sticky full S) | `isLiquidatableWithEB` false at `vc==0` → **value:0** migrate historically | Fixed live (#614 / 2026-05-06) | Fixed / out of live High |
| **PARTIAL** (`vc>0`, sticky S > rem×BPS) | Liquidatable check uses **S** → must fund | Still incomplete code | **Self-funded overcharge; no third-party theft** |

---

## 4. Disposition (project ledger)

| Item | Disposition after team reply |
|------|------------------------------|
| Mechanism (PARTIAL sticky + migrate deviation overstate) | **Real** — keep as code residual / incomplete-fix fact |
| Impact = shared-pool theft / High unfunded yield | **Rejected by team** — do **not** refile as third-party extraction without new conservation-breaking evidence |
| Impact = self-inflicted overcharge / network fee gift to DAO | **Accepted team model** for PARTIAL |
| Immunefi PARTIAL bounty (theft framing) | **Not viable** under stated team economics |
| Empty High on live | Still **not live** (hotfix) |
| Repo `main` source | May still predate empty hotfix; PARTIAL incomplete scaling remains in source |

### Reopen / refile only if

New evidence that **breaks** the team's conservation story, e.g.:

1. Post-migrate, operator accrual basis **strictly exceeds** cluster debit basis for the same period (operatorTotalVUnits ≰ Σ paying cluster getVUnits).
2. `isLiquidatableWithEB` / migrate gate can be bypassed so collateral funded ≪ **S** while operators still accrue on **S**.
3. Shared contract ETH falls below Σ (attacker net deposits + other honest residual) with attacker profit after full fee settlement of **their** cluster (not just op withdraw before debit settles).
4. A different composition (not PARTIAL sticky alone) recreates **unfunded** phantom units without matching cluster debit.

Restating "withdraw shows earnings" or "ratio ~2×" is **not** a reopen.

---

## 5. Artifact map

| Artifact | Role |
|----------|------|
| `proof/known-issues/SEC-SSV-05.yaml` | Parent KI; notes + immunefi metadata record team PARTIAL impact rejection |
| `proof/residuals/R-sec-ssv-05-partial-live-open.yaml` | PARTIAL residual; team thread close |
| `docs/audit/sec-ssv-05-partial-live-hotfix-verdict.md` | Pre-triage live bytecode PoC (mechanism) |
| `docs/audit/immunefi/SEC-SSV-05-PARTIAL-immunefi-report.md` | Submission pack (mechanism still accurate; impact framing superseded) |
| **This file** | Canonical thread model + team reply memory |

---

## 6. Agent rules (when continuing this thread)

1. **Read this file first** before any PARTIAL / sticky-migrate / #614 incomplete-fix discussion.
2. Do **not** invent a new High on the same root with the same impact claim.
3. Mechanism citations remain valid for **code quality / incomplete fix** narrative only.
4. If measuring economics, always settle **cluster debit + operator withdraw + network accrual** over the same block window and compare to attacker's **net deposits**, not withdraw alone.
5. Empty-path shared-pool drain PoC remains historically valid on **pre-hotfix** bytecode only.
