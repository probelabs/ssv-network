# Multi-role bug hunt + full signal triage — consolidated results

**Date:** 2026-07-10  
**Repo:** `/Users/buger/go/src/ssv-network`  
**Scope:** Immunefi Medium+ preferred; unprivileged reachability preferred  

## 1. Role selection

Source: `docs/audit/role-selection.md` (Proof builtin roles under reqforge `pkg/roles/builtin/`).

| Selected | Why |
|----------|-----|
| **auditor** | Adversarial second opinion; Immunefi packaging |
| **protocol-accounting-audit** | Core fit: fees, balances, EB units, liquidations, registries |
| **security** | Hostile input: reentrancy, callbacks, bulk ops, oracle, authz |
| **amm-defi-audit** | Partial fit: conservation, rounding, empty-supply rewards |
| **code-signal manual triage** | All 233 OpenGrep findings location-by-location |

Skipped: clmm-limit-order, bridge, wallet, zk, formal-proof, process/ledger roles, pipeline meta-router.

## 2. Subagent outputs (on disk)

| Role | Report | New Med+? |
|------|--------|-----------|
| auditor | `docs/audit/role-auditor.md` | **No** |
| protocol-accounting-audit | `docs/audit/role-protocol-accounting-audit.md` | **Yes → SEC-SSV-05 (PA-01)** |
| security | `docs/audit/role-security.md` | **No** |
| amm-defi-audit | `docs/audit/role-amm-defi-audit.md` | **No** |
| signals manual | `docs/audit/role-signals-manual-review.md` + checklist | **No** (0 TP_BUG) |

## 3. Signal triage (233 / 233)

| Disposition | Count |
|-------------|------:|
| TP_BUG (new) | **0** |
| TP_OBLIGATION | 24 |
| FP_SAFE | 198 |
| OUT_OF_SCOPE | 11 |
| NEEDS_HUMAN | 0 |

Top rules: unsafe-narrow-cast (56 FP), access-control (44), block-dependence (38; 6 → SEC-SSV-01 obligation), fixed-point (17). Inventory: `docs/audit/signal-inventory-full.json`.

**Conclusion:** Sensors did not surface a new bug. Residuals reinforce SEC-SSV-01/02 and Proof evidence ownership.

## 4. Known-issue set (after this pass)

| ID | Severity | Immunefi | Source |
|----|----------|----------|--------|
| **SEC-SSV-01** | Medium | Yes* | Upgrade fee execute guard |
| **SEC-SSV-03** | Medium | Yes* | ETH empty remove → EB reset undercharge |
| **SEC-SSV-05** | **High** (worst-case) | **Yes** | **SSV sticky EB → migrate phantom vUnits** |
| SEC-SSV-02 | Low | No | Empty cSSV fee orphan |
| SEC-SSV-04 | Low | No | Liquidate without latest EB |

\*Confirm live pending fee requests / program known-issue list (SSV-4).

### SEC-SSV-05 (new this pass)

- **Mechanism:** SSV `bulkRemove` ignores `clusterEB`; `migrateClusterToETH` with `vc==0` adds full sticky `vUnits` as deviation to every live operator + `daoTotalEthVUnits`; zero `msg.value` allowed (`isLiquidatableWithEB` false at `vc==0`).
- **Impact:** Unfunded operator/network fee accrual drains shared ETH (other clusters). **High** if attacker owns operators; **Medium** grief/insolvency with honest operators.
- **Not** SEC-SSV-03 (opposite direction: ETH empty *zeros* EB).
- **KI:** `proof/known-issues/SEC-SSV-05.yaml`
- **Tests (4/4 pass):**  
  `npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts`

## 5. Role verdicts (short)

| Role | Verdict |
|------|---------|
| auditor | No new Med+; confirmed SEC-SSV-01/03 surface; reentrancy/ACL clean |
| protocol-accounting | **PA-01 → SEC-SSV-05 High**; ledger otherwise holds modulo dust/SSV-10 |
| security | No new Med+; CEI + staticcall whitelist; unguarded deposit/register OK |
| amm-defi | No new Med+; conservation holds under active liquidation + non-empty cSSV |
| signals | 233 reviewed; 0 new bugs; suppress packs recommended for packing/keccak noise |

## 6. Counts for verifier

| Metric | Value |
|--------|------:|
| Roles run | 4 + signals pass |
| Signals reviewed | 233 / 233 |
| New TP_BUG from signals | 0 |
| New KI this pass | **1** (SEC-SSV-05) |
| Med+ set now | **3** (01, 03, **05**) |
| Low set | 2 (02, 04) |
| Integration mid+ tests | 01 + 03 + **05** |

## 7. Honest Proof coverage note

Overlay is still early: catalog/evidence sparse; signal obligations largely unowned; multi-role hunt is manual adversarial + sensor triage, **not** green `proof audit` coverage. Findings above are source- and integration-backed, not coverage-certified.
