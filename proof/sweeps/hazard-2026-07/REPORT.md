# Worst-case-first hazard sweep — REPORT

**Date:** 2026-07-23  
**Repo:** ssv-network (`ssv/network/Audit`)  
**Engine:** proof (v0.1.0-dev) + bounded parallel subagents (max 5 concurrent)  
**Doctrine:** exact `proof role show hazard-analysis --format agent` + worst-case-first method  
**Filing status:** **NONE filed** — awaiting human go (and zero majority `real_novel` survivors)

---

## 0. Bootstrap

| Check | Result |
|-------|--------|
| `proof --help` / `proof.yaml` | OK — project initialized |
| Role doctrine | Saved at `proof/sweeps/hazard-2026-07/hazard-analysis-role.txt` |
| Coverage gate | Set in `proof.yaml`: `project.checks.hazard_consequence.require_worst_case_scope: all` |
| CLI recognition | **`proof config set` rejects key as unknown** on this binary — YAML pin present for forward compatibility |
| `proof audit --check spec_lint_hazard_consequence` | **PASS** — “no issues found” (gate may not enforce `require_worst_case_scope` yet on this build) |

---

## 1. Discover (blind)

**Workers:** 10 component/seed passes (max 5 concurrent)

| Worker | Component |
|--------|-----------|
| clusters-A, clusters-B | SSVClusters + ClusterLib |
| staking-A | SSVStaking + cSSV |
| operators-A | SSVOperators + OperatorLib |
| validators-A | SSVValidators + ValidatorLib |
| dao-oracle-A | SSVDAO + ProtocolLib + EB storage |
| proxy-upgrade-A | SSVNetwork / Proxy / reentrancy / upgrade |
| whitelist-A | Whitelist modules |
| precision-A | Packed types / fee lattice |
| views-A | Views dual-book / bot surface |

**Raw yield:** **59 findings**  
**By severity (raw):** critical 5 · high 17 · medium 23 · low 14  

Raw artifacts: `proof/sweeps/hazard-2026-07/raw/*.json`

---

## 2. Route (catalog)

| Theme | Catalog classes |
|-------|-----------------|
| Reentrancy / whitelist callback | `reentrancy_protected`, `callback_sandboxed` |
| Shared ETH pool insolvency | `shared_pool_liability_fully_backed` |
| Sticky EB / derived vUnits | `derived_state_consistency`, `protocol_accounting_invariants_preserved` |
| Empty cSSV rewards | `empty_liquidity_reward_time_reviewed`, `reward_schedule_liveness_reviewed` |
| Upgrade fee packing | `upgrade_version_state_managed`, `fixed_point_rounding_reviewed` |
| Overflow / freeze | `overflow_safety`, `boundary` |
| Oracle root / quorum | `oracle_source_trustworthy`, `control_not_silently_disabled` |
| View/state burn mismatch | `view_execution_consistency` |
| Access short-circuit | `access_control_enforced`, `control_not_silently_disabled` |

### Catalog GAPs — filled 2026-07-24 + **upstreamed to reqproof main**

| Query | Class | Native path (probelabs/reqproof) |
|-------|-------|----------------------------------|
| `confused deputy` | `confused_deputy_prevented` | `pkg/catalog/data/domain/security/confused_deputy_prevented.yaml` |
| `enforcement identity` | `enforcement_identity_consistent` | `pkg/catalog/data/domain/security/enforcement_identity_consistent.yaml` |
| `fixed point` (literal) | use shipped `fixed_point_rounding_reviewed` | (no gap) |

**Upstream:** merged to `probelabs/reqproof` **main** as catalog **v1.9.0**
(`confused-deputy-enforcement-identity`, commit message
`catalog: v1.9.0 add confused_deputy_prevented and enforcement_identity_consistent`).
`catalog_version: 6`, domain `security`, evidence `[review, negative]`.

Project overlay under `proof/catalog/domain/` kept until local `proof` binary
embeds ≥1.9.0 (then delete overlays to avoid id collision).
`project.catalog.version` pin set to `1.9.0`.

Route map: `proof/sweeps/hazard-2026-07/route/obligation_map.md`

---

## 3. Dedup (KI store)

Matched against `proof/known-issues/SEC-SSV-01..05` and `proof/residuals/*`.

| Family | Rediscovered by workers | Disposition |
|--------|-------------------------|-------------|
| **SEC-SSV-01** legacy fee execute as ETH | operators-A | already_known |
| **SEC-SSV-02** empty cSSV orphan | staking-A, dao-oracle-A | already_known (upstream duplicate) |
| **SEC-SSV-03** empty ETH EB→32 baseline | validators-A (ETH path) | already_known / do_not_submit |
| **SEC-SSV-04** liquidate stale EB | (related views/oracle lag) | already_known |
| **SEC-SSV-05** sticky SSV EB + migrate phantom | validators-A, clusters-B (**critical**) | already_known; live empty fixed; **PARTIAL residual** tracked as `R-sec-ssv-05-partial-live-open` (submission pack already built) |
| Shared-pool unbacked accrual | operators/precision/clusters | composition of 05 / domain residual |
| Oracle max-EB auto-liq | dao-oracle-A | oracle **T-track** |
| DAO unbounded fee / disable liquidation | dao-oracle-A | owner **T-track** |

---

## 4. Verify (adversarial — 3 skeptics each)

**Candidates advanced to verify:** C1–C8 + FP-R (critical reentrancy claim)  
**Verdict artifacts:** 27 JSON files under `proof/sweeps/hazard-2026-07/verify/`  
**Majority rule:** keep only if `real_novel` votes > n/2

| ID | Claim | Majority | real_novel votes | KEEP |
|----|-------|----------|------------------|------|
| **FP-R** | Whitelist callback reentrancy double-pays ETH | **false_positive** (3/3) | 0 | no |
| **C1** | SSV uint64 overflow freezes exits | **false_positive** (2/3; 1 already_known) | 0 | no |
| **C2** | ensureETHDefaults bypasses fee window | **intended_design** (3/3) | 0 | no |
| **C3** | Whitelist contract address short-circuits ACL | **intended_design** (3/3) | 0 | no |
| **C4** | getBurnRateSSV silent truncation delays liq | **false_positive** (2/3) | 0 | no |
| **C5** | commitRoot(bytes32(0)) bricks EB | **false_positive** (2/3; 1 already_known T) | 0 | no |
| **C6** | Capacity fill blocks reactivate permanently | **false_positive** (2/3) | 0 | no |
| **C7** | Three-way burn inclusion mismatch | **false_positive** (2/3) | 0 | no |
| **C8** | accEthPerShare uint128 cast truncates/freezes | **false_positive** (2/3) | 0 | no |

### Highest-signal refutations

1. **FP-R (critical reentrancy):** `ISSVWhitelistingContract.isWhitelisted` is `external view` → **STATICCALL** (EIP-214). Cannot SSTORE / pay ETH / reenter mutators. Memory-writeback TOCTOU is dead under STATICCALL.  
2. **C1 overflow freeze:** mechanism exists; mainnet-scale product needs ~10k years or absurd DAO fees; SSV fees frozen post-v2; already documented residual.  
3. **C2 ensureETHDefaults:** SPEC Operator Fee Transition seed; not a governance bypass.  
4. **C7 burn predicates:** textually different, **extensionally equal** after `removeOperator` zeros fees.

### Disputed / variance notes

- **C1:** already_known vs false_positive split — both reject novelty; no dispute on filing.  
- **C8:** cast narrowing is real; dust-supply path theoretically truncates but maps to empty-liquidity residual class (SEC-SSV-02 family), not independent Med+ theft.  
- **No candidate** had a split with ≥1 `real_novel` vote.

---

## 5. Confirmed-novel ranked by severity

### **None.**

**0 / 59 raw findings** survived majority `real_novel` (≈0% vs expected 15–25% on a cold codebase — consistent with this repo already carrying SEC-SSV-01..05 + residuals + prior Quantstamp/Specter coverage).

### Rejected / already-known list (condensed)

| Bucket | Examples | Reason |
|--------|----------|--------|
| Already KI | sticky migrate phantom, empty cSSV, legacy fee execute, empty EB reset, stale liquidate | SEC-SSV-01..05 |
| PARTIAL residual | SSV partial-remove sticky (vc≥2) → migrate overstate | `R-sec-ssv-05-partial-live-open` (pack exists; not new KI) |
| Intended design | ensureETHDefaults, whitelist equality short-circuit, capacity multi-tenant | SPEC / dual-mode ACL / market contention |
| False positive | STATICCALL reentrancy, mainnet-unreachable overflow freezes, view-only burn truncation as liq bug | Source + bounds |
| T-track / owner-oracle | unbounded networkFee, zero liq collateral, zero root, max-EB auto-liq, Views module swap | Privileged / semi-trusted — not U-High |
| Low residual | dust deposit grief, migrate no nonReentrant (SSV ERC20), preview vs claim packing dust, privacy flag decoupling | Self-harm / design / dust |

---

## 6. Hazard consequence gate

```text
proof audit --check spec_lint_hazard_consequence
→ ✓ lint-hazard-consequence: no issues found
```

**Interpretation:** With `require_worst_case_scope: all` pinned in YAML, this proof binary still reports a clean gate (CLI does not accept the key). Treat the pin as **intent for newer proof builds**; do not assume silent worst-case gaps are currently enumerated by audit.

---

## 7. What you may want to pursue (ask — no auto-file)

Nothing new passed the verify majority. Optional human choices:

1. **No new KIs** (recommended default) — sweep complete; ledger already has 01–05 + PARTIAL residual.  
2. **Re-open/track only** low-priority defense-in-depth residuals as `proof residual` notes (not Immunefi), e.g.:
   - optional `commitRoot` reject `bytes32(0)`  
   - document/view fix for `getBurnRateSSV` cast style  
   - explicit global reentrancy on unguarded register (defense-in-depth despite STATICCALL)  
3. ~~**Catalog DRAFT** for gap classes~~ **DONE 2026-07-24** — `confused_deputy_prevented` + `enforcement_identity_consistent` under `proof/catalog/domain/`.  
4. **If PARTIAL not yet submitted** — that remains the only open novel-ish U-surface residual of SEC-SSV-05 family (already packaged earlier in session history).  
5. **Optional next:** ACCEPT either class onto relevant SYS-REQs via  
   `proof req edit <REQ> --add-obligation <class> --worst-case "..." --severity <level>`  
   (hazard-analysis ACCEPT breath) — not done automatically.

---

## Artifacts index

```
proof/sweeps/hazard-2026-07/
  hazard-analysis-role.txt
  DISCOVERY-BRIEF.md
  REPORT.md                          ← this file
  route/obligation_map.md
  raw/*.json                         ← 10 discovery workers
  raw/_aggregate.json
  dedup_clusters.json
  novel_candidates.json
  verify/C*-S*.json + FP-R-S*.json   ← 27 skeptic verdicts
  verify/_tally.json
```

**Rules followed:** audit-only product tree; no product source edits; no KI filed/pushed; max 5 concurrent subagents; verification mandatory.
