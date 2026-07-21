# SEC-SSV-05 — attacker models (severity clarification)

**Filed severity: High**  
**Do not read as “High or maybe Medium.”** Medium is only a *subset residual*, not the rating.

---

## Rule we use

Immunefi / audit severity is set on the **worst realistic unprivileged path the attacker can choose**, not on the friendliest operators they might accidentally pick.

`registerOperator` is **permissionless**. The attacker therefore **chooses** their operator set. They are not forced to use honest third-party operators.

---

## Scenario A — primary (→ **High**)

| Step | Who | Privilege |
|------|-----|-----------|
| Register 4 operators at chosen fee | Attacker | None (public `registerOperator`) |
| Own an SSV cluster using **only those** operator IDs | Attacker as cluster owner | None |
| Get / keep sticky high `clusterEB.vUnits` | Oracle/`updateClusterBalance` (or prior state) | Public update path once root exists |
| Empty `bulkRemoveValidator` | Attacker | Cluster owner |
| `migrateClusterToETH{value: 0}` | Attacker | Cluster owner |
| `withdrawAllOperatorEarnings` on each op | Attacker | Operator owner (same EOA / controlled wallets) |

**Profit:** Phantom `operatorEthVUnits` → ethSnapshot balance → **ETH out of the shared proxy**.  
**Source of ETH:** Any other cluster’s deposits / fee float in the same contract — **victims need not use the attacker’s operators**.  
**Test:** `SEC-SSV-05 CONFIDENCE: phantom earnings withdraw drains shared ETH funded by victim cluster`.

This is **theft of user funds** (shared-pool principal), unprivileged → **High**.

```
  Victim cluster (ops 10,11,12,13) ──deposit ETH──► [ SSVNetwork proxy ETH ]
  Attacker cluster (ops 1,2,3,4)  ──phantom units──► operator earnings ──withdraw──► Attacker
                         ▲
                         └── same undifferentiated contract balance
```

---

## Scenario B — residual only (→ Medium-class *impact*, not filed severity)

| Condition | Effect |
|-----------|--------|
| Cluster owner triggers sticky empty-migrate but operators are **third parties** | Those operators earn unfunded windfall; owner may not capture operator withdraw |
| Owner may still capture **partial** network-fee side via cSSV stake + `claimEthRewards` if they stake | Smaller / shared with other stakers |
| Other depositors | Still face socialized insolvency / claim freezes when float is eaten |

This is **griefing + mis-distribution** without guaranteed attacker capture of operator fees → **Medium-class residual**.

**Important:** Scenario B is **not required** for the exploit. An economically rational attacker always prefers Scenario A (own the operators). Rating **must not** be demoted by “assuming honest operators.”

---

## One-line for reports / Immunefi

> **High:** An unprivileged attacker registers their own operators, empty-removes a sticky-EB SSV cluster, migrates with zero collateral, and withdraws phantom operator earnings paid from other users’ ETH in the shared contract. Third-party “honest operators” are optional residual analysis only; they are not a precondition of the attack.

---

## What would demote or raise severity

| Change | Effect on severity |
|--------|-------------------|
| `registerOperator` became admin-only | Might force Scenario B → argue Medium for unprivileged users |
| Proof that migrate/`updateClusterBalance` cannot set sticky EB on SSV before empty remove | Mechanism break → drop finding |
| PoC framed as principal theft / protocol insolvency under Immunefi Critical impacts | Could **upgrade** to Critical (see severity note) |
| Empty live SSV migration population | Lowers *current live likelihood*, not mechanism severity |

### High vs Critical (short)

Filed **High** because Immunefi Critical excludes “unclaimed yield,” and the cash-out path is operator/network **earnings**. Fungible proxy ETH means deposits can still be drained physically — that is a **Critical upsell** only with explicit principal/insolvency framing. Full write-up: **`docs/audit/sec-ssv-05-severity-and-realism.md`**.

---

## Cross-links

- KI: `proof/known-issues/SEC-SSV-05.yaml` (`severity: high`)
- Confidence: `docs/audit/med-high-confidence.md`
- Severity + realism: `docs/audit/sec-ssv-05-severity-and-realism.md`
- Reproducer: `test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts`
