**Submission gist:** https://gist.github.com/buger/46a55d88b56db329bbe232f97835d3fd

**Archive gist:** https://gist.github.com/buger/6138879727eaefcaab3fa86ee3266a00

# Immunefi Report — SEC-SSV-05 PARTIAL (incomplete #614 residual)

**Program:** [SSV Network](https://immunefi.com/bug-bounty/ssvnetwork/)  
**Internal ID:** SEC-SSV-05 PARTIAL (incomplete-fix residual of closed empty High)  
**Recommended severity:** **Medium** (not High; empty path already remediated)  
**Impact titles:** Theft of unclaimed yield (fee overcharge); Griefing  
**Primacy of Impact:** Yes  
**Relation to closed report:** **Different claim surface** — not a refile of empty sticky High  

---

## 1. Title (submit as-is)

**Incomplete #614 hotfix: SSV partial validator remove leaves sticky EB; migrateClusterToETH overstates operator/DAO deviation for remaining validators on live modules**

---

## 2. Summary (≤5 sentences)

PR #614 / mainnet module hotfix (2026-05-06) correctly clears sticky `clusterEB.vUnits` when a **legacy SSV cluster reaches validatorCount==0**, and zeroes deviation inject on empty migrate. It does **not** scale sticky vUnits when only **some** validators are removed. A cluster with explicit high EB for N validators can remove k of N, keep full sticky vUnits, then `migrateClusterToETH` injects `sticky − remaining×BPS` as deviation — **overstating** each live operator’s `operatorEthVUnits` and `daoTotalEthVUnits` relative to honest scaled EB. Operators accrue and withdraw excess ETH from the **shared** proxy. Unprivileged attacker with private operators + unmigrated SSV cluster; **live** on current Clusters/Validators bytecode (codehash matches hotfix attestation).

---

## 3. Why this is not a duplicate of the closed empty High

| Closed empty High (#614 scope) | This residual |
|--------------------------------|---------------|
| `validatorCount == 0` after remove | **`validatorCount ≥ 1` remaining** |
| Zero-collateral migrate{0} free path | Migrate with remaining validators + collateral |
| Fixed: clear vUnits on empty; zero before deviation | **Still open:** SSV remove only clears when vc hits 0 |
| Team regression: empty / zero-validator migrate guards | Team regression **requires** deviation when **vCount=1** (honest EB) — does **not** scale sticky after partial remove |

Their own PR #614 test states: *“guard does NOT zero vUnits when vCount=1 — explicit deviation reaches DAO and operators.”* That is correct for **true** EB. The bug is **stale sticky** after partial remove without scale/refresh.

---

## 4. Root cause chain

| Step | Behavior | Location |
|------|----------|----------|
| 1 | Explicit EB on SSV (snapshot only) | `updateClusterBalance` SSV branch |
| 2 | Partial SSV remove: **no** vUnits scale | `SSVValidators` VERSION_SSV — only `if (vc==0) vUnits=0` |
| 3 | Migrate guard only if `vc==0` | `migrateClusterToETH` post-#614 |
| 4 | `deviation = sticky − vc×BPS` overstated | same |
| 5 | Accrual + `withdrawAllOperatorEarnings` | shared proxy ETH |

---

## 5. Proof of Concept (submission quality)

### Suite A — mechanism + ADHD honesty + production E2E

```bash
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```

Includes:

| Test | Role |
|------|------|
| PARTIAL harness | Sticky after remove-one; op/DAO deviation overstate |
| **ADHD CONTROL** | Rescale sticky → honest deviation only (root = missing scale) |
| **ADHD CONTRAPOSITIVE** | Zero sticky → 0 deviation (migrate not universally broken) |
| **ADHD ECONOMIC** | 4 ops each get 30k overstated deviation |
| **PRODUCTION E2E PARTIAL** | Legacy upgrade + real oracle + production withdraw |

### Suite B — live mainnet bytecode (hotfix modules)

```bash
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts
```

| Test | Role |
|------|------|
| CONTROL empty | Live hotfix: empty path earnings **0** |
| PARTIAL 2×64 | Live code: ~2× overstate + withdraw |
| PARTIAL MAX | Live code: ratio_bps **20000** |

Live modules: Clusters `0x3611…32B4`, Validators `0x9122…7499` (attestation match).

### Secret gist staging

**Secret gist:** https://gist.github.com/buger/6138879727eaefcaab3fa86ee3266a00

Local staging: `docs/audit/immunefi/poc-gists/sec-ssv-05-partial-submission/`.

---

## 6. Economics (honest pin)

See `docs/audit/freeze/top10-evidence/sec-ssv-05-partial-economic-pin.json`.

| Geometry | 7d committee excess @ default fee (4 ops) |
|----------|------------------------------------------|
| Mild 2×64 ETH | ~**0.00071 ETH** |
| MAX 2×2048 leave 1 | ~**0.023 ETH** |
| Illustrative 10×MAX leave 1 | ~**0.21 ETH** (upper story) |

Structural overcharge **2×–N×** on effective units; absolute wei at governance default fee is **Low–Medium borderline** for short windows — do **not** claim empty-path High drain.

---

## 7. Live population (honest)

Scan artifact: `docs/audit/freeze/top10-evidence/sec-ssv-05-partial-population.json`  
Scanner: `tools/ssv-specter/mainnet/partial-ssv-population-scan.ts`  
Fetched: **2026-07-22**

| Metric | Value |
|--------|------:|
| `ClusterMigratedToETH` (decoded) | **335** |
| Unique migrated clusters | **335** |
| Unmigrated candidates with last-event **vc ≥ 2** | **11** |
| On-chain `getClusterAssetType == SSV` for those 11 | **11 / 11** |

Sample (owner, ops, lastEventVc): see JSON `stillSsvSample` (includes clusters with lastEventVc up to **500** — large multi-val SSV books still on VERSION_SSV).

**Interpretation:** Operational residual realism is **supported**. PARTIAL is not lab-only. (Scan does not prove each has *explicit* high EB today; explicit EB remains attacker-settable via oracle path while still SSV.)

---

## 8. Impact mapping

| Claim | Mapping |
|-------|---------|
| Overstated operator earnings from shared float | Medium — theft of unclaimed yield / fee overcharge |
| Inflated network fee units | Same Medium economic grief |

**Not claimed:** Empty sticky High (fixed); Critical principal wipe; refile of closed report.

---

## 9. Recommended fix

1. On SSV **partial** remove: scale `clusterEB.vUnits` by remaining/old count (or floor to `vc×BPS` and clear excess deviation).  
2. On migrate: require `vUnits ∈ [vc×BPS, vc×BPS×(MAX_EB/32)]` or force rescale.  
3. Prefer: mirror ETH path baseline subtract on every remove for SSV when explicit EB is set.

---

## 10. References

- ADHD confidence: `docs/audit/ADHD-partial-confidence.md`  
- Live verdict: `docs/audit/sec-ssv-05-partial-live-hotfix-verdict.md`  
- PR #614 (empty fix): https://github.com/ssvlabs/ssv-network/pull/614  
- Residual: `proof/residuals/R-sec-ssv-05-partial-live-open.yaml`

---

## Team triage outcome (2026-08-14)

Project/Immunefi response to **leonidbugaev** (incomplete bug-fix / PARTIAL report):

| Axis | Outcome |
|------|---------|
| Mechanism (sticky after partial remove; #614 empty-only; migrate deviation overstate) | **Accepted** |
| Impact (shared-pool / third-party yield theft) | **Rejected** — self-funded deviation-only conservation |
| Framing | Overcharge ratio real but **self-inflicted**; migrate forces collateral to inflated **S** |

Full thread model and reopen conditions: [`../sec-ssv-05-partial-thread-model.md`](../sec-ssv-05-partial-thread-model.md).

**Submission status:** PARTIAL theft framing closed by team economics. Keep this report as mechanism archive only.
