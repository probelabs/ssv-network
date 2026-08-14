# 03 — Proof overlay, vectors, residuals, and catalog (Tare Sherlock)

**Source corpus:** `/workspace/.learn/2026-07-tare-sherlock-audit/`  
**SSV comparison target:** `/workspace/proof.yaml`, `/workspace/proof/`, `/workspace/specs/`  
**Date extracted:** 2026-07-22  
**Engagement context:** Sherlock contest external audit of Tare RWA loan/vault stack (Avalanche); nested monorepo with product under `tare-io__tare-contracts/`.

---

## 1. How Proof is used in the Tare Sherlock engagement

### 1.1 Overlay structure

Proof is the **governance / traceability / audit ledger**, not a Solidity formal solver. The contest workspace is an **overlay** (`trace_policy.mode: overlay_audit`) rooted beside the product package:

```text
.learn/2026-07-tare-sherlock-audit/          # monorepo / contest root
├── proof.yaml                               # project config (overlay)
├── proof/
│   ├── catalog/domain/                      # 10 project-local obligation classes
│   ├── known-issues/                        # KI-SECURITY-*.yaml (subset of SECURITY.md)
│   ├── residuals/                           # R-*.yaml + _INDEX.md refuse map
│   └── vectors/                             # 100+ V-*.yaml hunt campaigns
├── specs/{stakeholder,system,software,integration}/
│   ├── requirements/*.req.yaml              # STK/SYS/SW/INT frettish REQs
│   └── variables/*.vars.yaml                # component variables + decision tables
├── audit/findings|submissions|scratch/      # human campaign ledgers, ship freeze
├── docs/                                    # PROGRAM-RULES, ARCHITECTURE
└── tare-io__tare-contracts/                 # product + Foundry tests + SECURITY.md
    ├── contracts/**
    ├── test/audit_poc/**                    # PoCs + conservation + lattices
    ├── test/domain_fuzzer/**                # grammar + ghosts G0–G9 + CX_* twins
    └── proof/vectors/                       # 2 nested product-local vectors only
```

Key `proof.yaml` choices:

| Knob | Tare value | Meaning |
|------|------------|---------|
| `trace_policy.mode` | `overlay_audit` | External audit ledger over forked product |
| `stance` | `external-review` | Contest / third-party posture |
| `default_assurance_level` | `C` | Leaner gate than SSV’s B |
| `scope` | `tare-io__tare-contracts/contracts/**` | Production surface pin |
| Spec ladder | STK → SYS → SW → INT | Same four-layer prefixes as SSV |
| Named test suite | `tare-forge` → `forge test --match-path 'test/audit_poc/*'` | Evidence under nested package root |
| Code MC/DC | `checks.code_mcdc` on monorepo-relative `tare-io__tare-contracts/contracts` | ENS-style nested layout note |

Nested monorepo lesson (from Tare `proof.yaml` comments): bare `contracts/` only works for single-repo layouts; package pattern must be monorepo-relative so Proof finds production files and runs Foundry under `working_dir`.

### 1.2 Vectors as hunt campaigns (not unit-test stubs)

Each `proof/vectors/V-*.yaml` is a **campaign card**:

- **Identity:** `id`, `title`, `description`, `priority` (P0/P1)
- **Lifecycle status:** `unresearched` → researched → terminal disposition
- **Threat model tags:** `U` (untrusted), `T` (trusted), sometimes `ST` (semi-trusted after approval)
- **Axes / roles:** domain axes (`nav`, `pause`, `accounting`) + `related_roles` (security, hazard-analysis, erc7540-async-vault-audit, …)
- **Obligations:** `related_obligation_classes` (catalog + core DeFi classes)
- **Program kinds:** `lending`, `vault`, `core`, `async-vault`, `rwa`
- **Closeout:** `close_note`, `campaign_log[]` with timestamps and actors
- **Links:** `related_residuals`, `related_known_issues`, `poc_path`, `evidence`, `code_refs`, optional `research.triple_checked`

**Terminal dispositions used in Tare** (from disposition ledger + vector YAML):

| Status | Meaning |
|--------|---------|
| `closed-null` | Surface forced; no novel untrusted High/Medium under contest filter |
| `closed-ki` | Same root as SECURITY.md / KI; do not refile |
| `closed-oos` / OOS trust framing | Requires trusted-role malice as root (IM/PM/servicer/…) |
| `residual` / `closed` + residual notes | Real behavior, not clean High (approval-class, self-help, integrator view) |
| `unresearched` | Campaign not yet triple-checked (target: zero at exit) |

Full first wave disposition (70 vectors): **45 closed-null · 23 closed-ki · 2 residual · 0 novel High**. Vectors later grew beyond 70 (hazard, pause lattice, CLE grammar, multi-loan, etc.) with the same vocabulary.

**Triple-check research block** (example pattern on closed vectors):

```yaml
research:
  triple_checked: true
  checked_at: '2026-07-20'
  pass1_surface: '...'   # code anchors / gates
  pass2_trust: '...'     # who must be malicious
  pass3_high_gate: '...' # why not clean High
  anchors: 'File.sol:L-L'
  verdict: '...'
```

### 1.3 Residuals as freeze + anti-dilution

`proof/residuals/` is a **machine-readable refuse map**, not a backlog of open bugs.

Each residual YAML carries:

- `status: closed` (all 19 in the exit map)
- `severity` framing + `kill_number` / `kill_domain` / `kill_method` quantitative park
- `sample_table` of campaign pairs and mid-failure counts
- **`reopen_if`** active assumptions (the only legal reopen gate)
- `source_vector`, `do_not_refile_as[]`, `strengthens[]` (residual graph)
- Optional link to domain-fuzzer / PoC suite paths

`proof/residuals/_INDEX.md` adds a **closed refuse-code enum** (`EXHAUSTED_NULL`, `OOS_TRUST`, `KNOWN_ISSUE`, `APPROVAL_CLASS`, `MED01_AMPLIFY`, `MED02_TWIN`, `LOW_SELF_HELP`, `INTEGRATOR_VIEW`, `GUARDIAN_ROOT`, …) and a table every subagent must match before polishing a “new Medium.”

**Policy:** prefer the index over mutating residual YAML (tooling stability); ship set (MED-01/02) is frozen separately via `SHIP-FREEZE.md` + SHA-256 evidence bindings.

### 1.4 Catalog (domain obligation classes)

`proof/catalog/domain/` holds **project-local** obligation class YAMLs (category `domain`), e.g.:

| Class | Domain theme |
|-------|----------------|
| `cross_loan_contamination` | Per-loan ledger isolation under shared USDC custody |
| `nav_pricing_unfairness` | Discretionary RWA NAV factors vs external oracles |
| `operator_custody_escalation` | 7540 / NFT operator after voluntary grant |
| `permanent_asset_freeze` | Stuck principal / approval freezes |
| `stale_view_price_trap` | View ≠ execution price |
| `dead_share_bias` | Dead shares / share price bias |
| `async_claim_dust_strand` | 7540 dust / claim residues |
| `open_offer_share_mispricing` | Secondary offer vs vault share price |
| `false_safety_pause` | Pause flags that do not halt value motion |
| `multi_controller_pool_grief` | Shared 7540 controller pools |

Catalog entries are full obligation specs: `applies_when` (tags + trigger phrases), `example_req`, `if_missing`, `recommended_evidence`, CWE refs, `fit_examples` / `antifit_examples` with provenance to Tare SW-REQs. Campaign 3 used `proof catalog suggest` + agent code reading because embedding scores alone were often &lt; 0.5.

### 1.5 Spec ladder + campaigns

```text
STK-REQ  stakeholder goals
  └── SYS-REQ  system guarantees (e.g. approve_requires_fresh_nav)
        ├── SW-REQ  component frettish (30 software REQs; numeric vars + decision tables)
        └── INT-REQ  cross-module conservation / MED themes (G1 vault×7540, ownership nonce, …)
```

Campaign flow used in the engagement:

1. **Vector lattice** — enumerate surfaces → disposition every V-*  
2. **Surface hunts** (`HUNT-*`) — loans, ledger, vault, exchange, auth, creative  
3. **Campaign 2 residual** — untrusted red team, 7540 matrix, production wiring  
4. **Campaign 3** — frettish SW-REQs + MC/DC + hazard catalog + creative fuzz  
5. **Domain fuzzer** — role-aware grammar + ghosts G0–G9 + extension suites  
6. **Exit** — residuals closed, ship freeze MED-01/02 only, refuse map for anti-dilution  

Null campaigns are **first-class evidence** (Metric/Raydium-style), not failed hunts.

---

## 2. Brief comparison: Tare vs SSV Proof layout

| Dimension | Tare Sherlock | SSV Network (this repo) |
|-----------|---------------|-------------------------|
| **Root config** | `proof.yaml` at contest monorepo root | `/workspace/proof.yaml` |
| **Purpose string** | Contest external audit of RWA stack | Strict overlay ledger for clusters/operators/validators/staking |
| **Assurance default** | `C` | `B` |
| **Catalog version** | Local domain catalog (project DRAFT classes); hazard review cites 1.7.0 | `catalog.version: "1.7.0"` + DeFi obligation_classes list in yaml |
| **Vectors** | ~100+ campaign cards under `proof/vectors/` | ~24 under `/workspace/proof/vectors/` (V-SSV-*, V-STK-*, V-DA01-*, …) |
| **Residuals** | First-class `proof/residuals/` + refuse enum index | Residual notes mostly inside `close_note` / KI files (no residuals/ tree) |
| **Known issues** | `KI-SECURITY-12.yaml` etc. + authoritative `SECURITY.md` #1–31 | `proof/known-issues/SEC-SSV-0*.yaml` with `affected_requirements` + evidence manifests |
| **Evidence** | PoC digests in `EVIDENCE-BINDINGS.md`; forge logs under `audit/scratch/` | `proof/evidence/*-reproducer.yaml` + Hardhat/Foundry tests |
| **Reviews / changes / signals** | Sparse (findings markdown driven) | Rich: `proof/reviews/REVIEW-*`, `proof/changes/CHG-*`, OpenGrep packs under `proof/signals/` |
| **Nested product proof/** | 2 vectors only under package (`V-erc7540-operator-graph`, `V-set-calculator-mid-pending`) | N/A (single package) |
| **Obligation density on REQs** | Heavy `obligation_checklist` / `obligation_hazards` / suppressions on SW-REQ | Same pattern on SW/SYS/INT REQs; SSV also wires DeFi classes in `proof.yaml` |
| **Test evidence command** | Foundry `audit_poc` named suite | `just test-unit` / Hardhat + Foundry mix |
| **Ship freeze** | Explicit MED-01/02 + residual refuse map | Immunefi mid-plus package + SEC-SSV-01/03/05 |

**Shared DNA:** overlay_audit, four-layer REQs, vector campaign_log, closed-null / closed-ki vocabulary, Verifies comments linking tests → REQs, obligation classes as hunt axes.

**Tare innovations worth porting:** residuals tree + refuse enum, domain catalog DRAFT classes, triple-check research blocks, evidence SHA-256 freeze pack, domain-fuzzer ghost conservation as residual kill numbers.

**SSV strengths already present:** known-issue → requirement IDs, evidence manifests, reviews/changes/signals pipeline, broader built-in DeFi obligation_classes in `proof.yaml`.

---

## 3. What vectors/campaigns look like — domain-specific obligation patterns

### 3.1 Vector shapes

**A. Surface guard vector** (e.g. `V-nav-freshness`):

- Axes: `nav`, `freshness`
- Obligations: `derived_state_consistency`, `stale_view_price_trap`, `parameter_boundary_safe`, …
- Research triple-check ends `closed-null` when claim-time price is locked and approve paths block stale NAV

**B. Known-issue lattice vector** (e.g. `V-pause-lattice`):

- Status `closed-ki` + `related_residuals` (`R-pause-lattice`, `R-vst-inert-pause`, …)
- Documents multi-contract pause independence as ops false-safety, not fund theft
- PoC matrix (PL-1..6) becomes campaign_log evidence

**C. Hazard / conservation campaign** (e.g. `V-hazard-nav-finalize-accounting`, `V-shared-pool-cash-backing`):

- Obligations: `protocol_accounting_invariants_preserved`, `accounting_delta_safe`, `shared_pool_liability_fully_backed`
- Residual park points to G1–G9 conservation residuals

**D. Nested product vector** (e.g. `V-erc7540-operator-graph`):

- Explicit `disposition: residual_approval_class`, `severity_ceiling`, `bounty_guess`
- Inline residual sub-records with `requires` / `why_not_high`
- Full evidence + code_refs list

### 3.2 Domain-specific obligation patterns (Tare RWA)

| Pattern | Obligation class(es) | Contestable claim class |
|---------|----------------------|-------------------------|
| Shared USDC vs Σ ACC_CASH | `shared_pool_liability_fully_backed`, `accounting_delta_safe` | High if untrusted hole |
| Per-loan key isolation | `cross_loan_contamination` | Sherlock cross-loan harm even with in-loan trusted roles |
| NAV freshness / nonce | `derived_state_consistency`, `stale_view_price_trap` | Medium DoS (MED-01) vs High free mint |
| Async 7540 operator | `operator_custody_escalation`, controller isolation | Residual unless permissionless |
| Pause false-safety | `silent_false_safety_reviewed`, `emergency_stop_effectiveness_reviewed` | Low/ops unless fund path |
| CLE freeform | ledger zero-sum + ACC_CASH ban | Known servicer #5 unless untrusted write |
| Named-buyer exchange | `access_control_enforced`, atomic settlement | MED-02 economics residual |

### 3.3 SSV analogue patterns

| SSV vector | Obligation pattern |
|------------|--------------------|
| `V-SSV-cluster-accounting` | `accounting_delta_safe`, accrual snapshot CEI, packed bounds |
| `V-STK-REWARD-INDEX` | `shared_pool_liability_fully_backed`, empty liquidity reward time |
| `V-SSV-ORACLE-COMMIT-QUORUM` | oracle bounds + access control |
| `V-SSV-TOKEN-CONSERVATION` | ERC-20 / ETH conservation |

Same **obligation-as-hunt-axis** idea: vectors name the class, campaigns try to break it under U/T models, close with null/KI/residual.

---

## 4. Test annotations / Verifies / evidence → REQs

### 4.1 Comment grammar

**Tare Foundry (header + per-test):**

```solidity
/**
 * // Verifies: SW-REQ-260720-A4FX (per-loan isolation of CLE writes)
 * // Verifies: SW-REQ-260720-8Z13 / CWEZ (ACC_CASH non-neg / cash ban)
 */
// Verifies: SW-REQ-260720-AW9R
// Verifies: SW-REQ-260720-ADA0
```

Also used: `Vectors: V-pause-lattice, …` in file headers; domain fuzzer `residualLink: "R-…"` in threat catalog; counterexample tests `@dev Residual: R-ledger-mark-lag-lazy-im`.

**SSV Hardhat (richer MC/DC + obligation rows):**

```typescript
// Verifies: INT-REQ-260722-XRC1
// MCDC INT-REQ-260722-XRC1: oracle_commit_quorum_interface=T => TRUE
// INT-REQ-260722-XRC1:operation_outcome_recorded_faithfully:negative
// INT-REQ-260722-XRC1:access_control_state_mutation:nominal
```

SSV binds **REQ : obligation_class : evidence_class** on the same lines that feed Proof MC/DC / under-modeled checks.

### 4.2 REQ-side informal_verification

Integration REQs point at Foundry paths:

```yaml
# INT-REQ-260721-K4VN (vault reserved USDC covers 7540 liabilities)
informal_verification:
  method: foundry_property
  evidence: tare-io__tare-contracts/test/audit_poc/GlobalConservation.t.sol
  verified: false
traces:
  satisfies:
    - SYS-REQ-260720-CAMP
obligation_checklist:
  - invariant_preservation
  - protocol_accounting_invariants_preserved
  - shared_pool_liability_fully_backed
```

MED-01 theme INT-REQ documents the finding **as residual behavior** (nonce bump → temporary freeze), with evidence `MediumE2E_Untrusted.t.sol`, not as “requirement failed = must fix before ship” in the contest overlay.

### 4.3 Evidence bindings outside Proof YAML

Tare’s ship set uses a **human freeze pack** (`EVIDENCE-BINDINGS.md`):

- Pin commit SHA  
- PoC paths + counterexample twins + mutation guards  
- SHA-256 digests of writeups, tests, SECURITY.md  
- Gist IDs for secret PoCs  
- 30s re-verify forge commands  

Proof residual/vector YAMLs link into that pack; digests are not only inside `proof/evidence/`.

### 4.4 Known issues → vectors → REQs

| Layer | Tare | SSV |
|-------|------|-----|
| KI file | `KI-SECURITY-12.yaml` → `source_vector: V-trusted-spender-max-allowance` | `SEC-SSV-01.yaml` → `affected_requirements: [SYS-REQ-…, STK-REQ-…]` |
| Vector | `related_known_issues` / `closed-ki` | `related_known_issues: [SEC-SSV-02]` |
| Residual | refuse `KNOWN_ISSUE` | close_note references SEC-SSV-* |

SSV’s KI → **explicit requirement IDs** is stronger for Proof completeness graphs; Tare’s KI → **SECURITY.md section + vector** is stronger for contest de-dupe against sponsor known issues.

---

## 5. Five techniques to improve SSV Specter + Proof ledger integration

### Technique 1 — Residual refuse map (`proof/residuals/`)

**Steal:** Tare’s 19 closed residuals + `_INDEX.md` refuse-code enum + `reopen_if` assumptions + `do_not_refile_as`.

**Apply to SSV:**

- Promote sticky-EB / empty-supply orphan / dual-cluster transition near-misses from long `close_note` text into `R-SSV-sticky-eb-empty.yaml`, `R-STK-empty-cssv-orphan.yaml`, etc.
- Enum: `EXHAUSTED_NULL`, `KNOWN_ISSUE` (SEC-SSV-*), `ORACLE_TRUST`, `UPGRADE_WINDOW`, `PACKING_DUST`, …
- ADHD / multi-agent hunts must match the index before inventing a new Immunefi Medium.

**Why:** SSV already has closed-ki vectors; residuals prevent re-hunting SEC-SSV-02/03/05 compositions as “new Highs.”

### Technique 2 — Domain catalog DRAFT classes for staking / DVT

**Steal:** Project-local `proof/catalog/domain/*` with fit/antifit examples and trigger phrases.

**Apply to SSV (example classes):**

| Proposed class | Surface |
|----------------|---------|
| `sticky_effective_balance` | EB snapshots survive empty cluster / re-register |
| `dual_denomination_partition` | SSV vs ETH cluster fee indices and balances |
| `vunit_fee_scaling` | ceil EB→vUnits; network/operator fee burn |
| `oracle_merkle_quorum_freshness` | commitRoot mono block + weighted quorum |
| `cssv_reward_accumulator_solvency` | accEthPerShare vs stakingEthPoolBalance |
| `upgrade_fee_generation_stamp` | declare/execute across UPGRADE_TIMESTAMP |

Wire classes into SW/SYS obligation_checklist and into vector `related_obligation_classes` (as Tare did for NAV/cross-loan).

### Technique 3 — Triple-check research blocks + disposition ledger

**Steal:** Every vector ends with `research.pass1_surface / pass2_trust / pass3_high_gate` and a single disposition table (`vector-dispositions.md`) with counts.

**Apply to SSV:**

- Fill `research:` on all `V-SSV-*` / `V-STK-*` still thin on trust-model text.
- Maintain `docs/audit/vector-dispositions.md` (or under `.proof/`) with closed-null / closed-ki / residual counts after each Specter role wave.
- Campaign exit memo pattern: ship set + “0 novel High is honest” stop condition.

### Technique 4 — Domain fuzzer ghosts ↔ residual kill numbers

**Steal:** Role-aware action grammar + hard invariants G0–G9 after every move; residual YAML `kill_number` / `sample_table` quantifies null.

**Apply to SSV:**

- Ghosts for: Σ cluster balances ≤ contract token/ETH custody; ethDaoBalance + operator earnings + staking pool vs fees; dual SSV/ETH partition non-negative; oracle monoblock; cSSV supply vs staked SSV.
- Park multi-day invariant campaigns as `R-domain-fuzzer-ssv-conservation` with reopen_if on concrete ghost breaks.
- Link Specter roles (`role-protocol-accounting-audit`, `role-foundry-halmos-audit`) to residual IDs in campaign logs.

### Technique 5 — Ship freeze + evidence digests + nested suite hygiene

**Steal:** `EVIDENCE-BINDINGS.md` (SHA-256 of PoCs/writeups), named Foundry suite for Proof (`tare-forge`), MED mutation guards (anti-PoC).

**Apply to SSV:**

- For Immunefi package: digests of `docs/audit/immunefi/SEC-SSV-0*.md`, PoC tests, and `proof/evidence/*-reproducer.yaml`.
- Ensure Hardhat/Foundry commands in `proof.yaml` `commands.tests` are monorepo-correct and match Verifies witnesses.
- Add anti-PoC mutation tests (wrong upgrade timestamp, wrong scale, no sticky EB) that **kill** the finding if path assumptions fail — mirrors `CX_MED_MutationGuards`.
- Keep KI files’ `affected_requirements` in sync when new INT/SW REQs land (Tare sometimes left REQs draft/`verified: false`; SSV should drive `verified` true when digests bind).

---

## 6. Quick reference — file map

| Need | Tare path |
|------|-----------|
| Overlay config | `.learn/2026-07-tare-sherlock-audit/proof.yaml` |
| Vectors | `…/proof/vectors/V-*.yaml` |
| Residuals + refuse enum | `…/proof/residuals/_INDEX.md` |
| Domain catalog | `…/proof/catalog/domain/*.yaml` |
| SW/INT REQs | `…/specs/{software,integration}/requirements/` |
| Verifies examples | `…/tare-io__tare-contracts/test/audit_poc/{CLE_AdversarialGrammar,MediumE2E_Untrusted,PauseLattice}.t.sol` |
| Disposition ledger | `…/audit/scratch/vector-dispositions.md` |
| Campaign exit | `…/audit/findings/CAMPAIGN-EXIT-MEMO.md` |
| Evidence freeze | `…/audit/findings/EVIDENCE-BINDINGS.md` |
| Nested vectors | `…/tare-io__tare-contracts/proof/vectors/` |

| Need | SSV path |
|------|----------|
| Overlay config | `/workspace/proof.yaml` |
| Vectors | `/workspace/proof/vectors/` |
| Known issues | `/workspace/proof/known-issues/` |
| Evidence | `/workspace/proof/evidence/` |
| Reviews / changes / signals | `/workspace/proof/{reviews,changes,signals}/` |
| Specs | `/workspace/specs/{stakeholder,system,software,integration}/` |
| Verifies examples | `/workspace/test/unit/SSVDAO/accessControl.test.ts` |

---

## 7. Takeaway for Specter + Proof on SSV

Tare proves that a **contest-grade Proof overlay** is not “more REQs only.” It is:

1. **Vectors as exhaustive hunt cards** with threat model and triple-check  
2. **Residuals as closed refuse gates** with reopen assumptions  
3. **Domain obligations** that encode RWA/staking-specific failure modes  
4. **Tests that cite REQs (and vectors/residuals)** with reproducible digests  
5. **Exit discipline** that treats null High count as evidence of exhaustion  

SSV already has the overlay skeleton, KI→REQ links, signals, and DeFi obligation classes. The highest-leverage import is Tare’s **residual refuse map + domain catalog + quantified conservation residuals**, so Specter multi-role waves stop re-litigating SEC-SSV-* and start forcing only **new root assumptions**.
