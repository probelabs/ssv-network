# Immunefi Report — SEC-SSV-05

**Program:** [SSV Network](https://immunefi.com/bug-bounty/ssvnetwork/)  
**Internal ID:** SEC-SSV-05 (PA-01)  
**Recommended severity:** **High**  
**Impact titles:** **Theft of unclaimed yield**; Temporary freezing of funds  
**Critical upsell (optional):** Direct theft of user funds / Protocol insolvency — only with explicit principal/insolvency framing  
**Primacy of Impact:** Yes  

---

## 1. Title (submit as-is)

**SSV empty-remove leaves sticky effective-balance units; `migrateClusterToETH` with zero validators injects permanent phantom operator/DAO vUnits that drain shared ETH via fee withdraw**

---

## 2. Summary (≤5 sentences)

On **VERSION_SSV**, `bulkRemoveValidator` never touches `clusterEB.vUnits` (unlike ETH empty-remove, which zeros remaining deviation). Sticky high vUnits + `migrateClusterToETH` with `validatorCount==0` treats full sticky units as **deviation** (`baseline=0`), crediting every live operator’s `operatorEthVUnits` and `daoTotalEthVUnits` with **no** paying validators and **no** collateral (`msg.value=0` is allowed because `isLiquidatableWithEB` returns false at `vc==0`). Operators accrue and withdraw unfunded ETH from the **shared** network proxy balance (other clusters’ deposits). An unprivileged attacker registers their own private operators, owns the SSV cluster on that set, and captures the yield. Filed **High** (theft of unclaimed yield); Critical only if triage treats fungible deposit drain as principal theft.

---

## 3. Vulnerability details

### Root cause chain

| Step | Behavior | Location |
|------|----------|----------|
| 1 | SSV `updateClusterBalance` only snapshots EB | `SSVClusters` else-branch |
| 2 | SSV remove ignores `clusterEB` | `SSVValidators` VERSION_SSV |
| 3 | ETH empty **does** clear remaining EB | Same file VERSION_ETH (contrast) |
| 4 | `vc==0` → not liquidatable | `ClusterLib.isLiquidatableWithEB` |
| 5 | migrate: `deviation = vUnits - vc×BPS` → full sticky when vc=0 | `migrateClusterToETH` |
| 6 | Accrual: `effectiveVUnits = deviation + ethValidatorCount×BPS` | `OperatorLib.updateSnapshotSt` |
| 7 | Withdraw: `CoreLib.transferBalance` from shared proxy | `withdrawAllOperatorEarnings` |

### Scenario A (primary — sets High)

Fully unprivileged and product-realistic:

1. `registerOperator` ×4, **private**, whitelist attacker wallet (official solo / private-cluster path).
2. Own legacy **SSV** cluster on those operator IDs with sticky high EB.
3. Empty-remove all validators → sticky `clusterEB.vUnits` remains.
4. `migrateClusterToETH{value: 0}`.
5. Mine blocks; `withdrawAllOperatorEarnings` on each op.
6. ETH leaves shared proxy funded by **any** other clusters’ deposits (victims need not share attacker’s operators).

**Do not demote** for “honest third-party operators” — attacker is not forced to use them.

### Scenario B (residual only)

If operators are third parties, they capture windfall; owner may get partial network-fee share. Still harms depositors — **Medium-class residual**, not filed severity.

### Why High not Critical (default)

| High | Critical would need |
|------|---------------------|
| Cash-out is **operator/network earnings** (Immunefi: theft of unclaimed yield) | Prove **direct principal theft** of deposits as the impact class |
| Rate-limited continuous drain | One-shot unrestricted TVL wipe |
| SSV migration + sticky EB preconditions | Always-on path for all ETH clusters |
| Temporary claim freezes when float empty | Permanent freeze without upgrade path |

Fungible proxy ETH means deposits *physically* leave — argue Critical only with that framing + PoC.

### Worst case scale

| Input | Result |
|-------|--------|
| MAX_EB 2048 ETH/val | `vUnits = 640_000` per validator |
| N validators | `N × 640_000` phantom units on each live op |
| Cap | `validatorsPerOperatorLimit` (e.g. 3000) |
| Duration | Until attacker self-liquidates (they will not); no third-party liq at vc=0 |

---

## 4. Impact (Immunefi mapping)

| Claim | Mapping |
|-------|---------|
| Withdraw phantom operator earnings from shared ETH | **High — Theft of unclaimed yield** |
| `ETHTransferFailed` when float exhausted | **High — Temporary freezing of funds** |
| Optional: deposits backing the pool | Critical upsell (principal / insolvency) |

---

## 5. Recommended fix (actionable)

1. **SSV remove:** on empty (and preferably always), clear/scale `clusterEB.vUnits` like ETH path.
2. **`migrateClusterToETH`:** if `validatorCount==0` or `vUnits` inconsistent with `vc`, force `vUnits=0` and **do not** add deviation.
3. **Reject** empty migrate or require non-zero collateral / consistency proof.
4. **Permissionless cleanup** for `active && vc==0 && vUnits>0` (clear deviation).

---

## 6. Proof of Concept

**Secret gist (PoC only — test + run instructions):**  
https://gist.github.com/buger/2f845a13aea65a64c1dc35ba3e5d2bc3  

Gist files: `README.md`, `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` (no KI/report).

```bash
# 1) Clone audited ssv-network
git clone https://github.com/ssvlabs/ssv-network.git && cd ssv-network
git checkout v2.0.0   # or commit under review
npm ci

# 2) Copy gist test into the tree
mkdir -p test/integration/audit
cp /path/to/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
   test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts

# 3) Run
npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```

**Expected:** **8 passing** (mechanism + 2 PRODUCTION E2Es (empty + PARTIAL) E2E with distinct-operator victim and production `withdrawAllOperatorEarnings`).

Harness tests use `mockWithdrawAllEthEarnings` / mock sticky vUnits where noted; E2E does not.

---

## 6b. Live residual (unassailable honesty)

| Path | Live mainnet (post 2026-05-06 hotfix) | PoC |
|------|--------------------------------------|-----|
| Empty sticky migrate | **Patched** | PRODUCTION E2E empty (v2.0.0 / pre-hotfix code) |
| PARTIAL remove-one → migrate | **Still open** | PRODUCTION E2E PARTIAL + live-bytecode suite |

Do **not** claim empty path is live High without PARTIAL. Lead with shared-pool drain + production withdraw; attach live PARTIAL proof so “already fixed” cannot kill the whole report.

## 7. References

- KI: `proof/known-issues/SEC-SSV-05.yaml`
- Attacker models: `docs/audit/sec-ssv-05-attacker-models.md`
- High vs Critical + realism: `docs/audit/sec-ssv-05-severity-and-realism.md`
- Confidence: `docs/audit/med-high-confidence.md`
- SSV solo/private operators: https://docs.ssv.network/stakers/solo-stakers/
