# PoC ↔ Findings Pipeline (from Tare Sherlock learn corpus)

**Source corpus:** `/workspace/.learn/2026-07-tare-sherlock-audit/`  
**Companion SSV packs:** `/workspace/docs/audit/immunefi/`, Specter ADHD memo  
**Date extracted:** 2026-07-22  

This note captures **how Tare structured PoCs, submissions, residuals, minimize-walk evidence, and judge defense** — plus five concrete techniques reusable on SSV Network.

---

## 0. Directory map (absolute paths)

| Layer | Path | Role |
|-------|------|------|
| Ship writeups | `/workspace/.learn/2026-07-tare-sherlock-audit/audit/submissions/` | GH-style bodies (`MED01-*.md`, `MED02-*.md`) |
| Judge pack | `.../audit/findings/judge-pack/` | Watson single entry + runbooks + defense checklist |
| Ops cards (not contest) | `.../audit/findings/ops-runbooks/` | Sponsor incident mitigations for shipped Mediums |
| Campaign findings | `.../audit/findings/*.md` | Hunt boards, freeze, exhaustion, dual-track ledger |
| Findings candidates | `.../audit/findings/candidates/` | NULL / borderline parking lot under findings |
| Top-level candidates | `.../candidates/` | Early MED/NULL cards + ad-hoc hunt `.sol` |
| Scratch evidence | `.../audit/scratch/` | forge logs, walk dumps, PASS freezes, vector dispositions |
| Ship e2e PoCs | `.../tare-io__tare-contracts/test/audit_poc/` | Multi-suite Foundry PoCs (authoritative narrative) |
| Domain fuzzer | `.../tare-io__tare-contracts/test/domain_fuzzer/` | Handler grammar + ghosts + extensions |
| Counterexamples | `.../test/domain_fuzzer/counterexamples/` | Minimized `CX_*` regression library |
| Hunt suites | `.../test/domain_fuzzer/hunt/` | `MED_Hunt_*.t.sol` forced-angle matrices |
| Minimize recipe | `.../scripts/minimize_walk.md` | Dump → CX hand-minimization |
| Proof root | `.../proof.yaml` | Specter/proof project; lint includes `test/audit_poc/**` |
| Vectors | `.../proof/vectors/` | `V-*.yaml` dispositions (70 campaign set) |
| Residuals | `.../proof/residuals/` | `R-*.yaml` + `_INDEX.md` refuse map |
| Known issues | `.../proof/known-issues/` | `KI-SECURITY-*.yaml` linked from vectors |
| Product KI list | `.../tare-io__tare-contracts/SECURITY.md` | SECURITY #1–31; do-not-refile without new angle |

---

## 1. How PoCs are structured and named — and how they connect to findings

### 1.1 Three PoC tiers (name → purpose)

```
candidates / findings/candidates / hunt suites
        ↓ (impact + untrusted root?)
audit_poc ship e2e  (MED01_*, MED02_*, test_E2E_*)
        ↓ (minimize)
domain_fuzzer/counterexamples  (CX_*, test_CX_*)
        ↓
audit/submissions + judge-pack + secret gist
```

| Tier | Path pattern | Naming | Connects to |
|------|--------------|--------|-------------|
| **Hunt / force-null** | `test/domain_fuzzer/hunt/MED_Hunt_<Surface>.t.sol` | Contract `MED_Hunt_<Surface>`; tests often `test_H*` angles | `candidates/NULL-*.md` or `findings/candidates/NULL-*.md`; log under `audit/scratch/hunt-*.log` |
| **Ship e2e** | `test/audit_poc/MediumE2E_Untrusted.t.sol` | **One file, multiple contracts:** `MED01_<Story>`, `MED02_<Story>`; tests `test_E2E_<Story>` | `audit/submissions/MED0N-*.md`; GH #1/#2; gist embeds |
| **Minimized CX** | `test/domain_fuzzer/counterexamples/CX_<ShortName>.t.sol` | Contract `CX_<ShortName>`; tests `test_CX_<…>`; header Residual + Classification | Same residual as e2e; shorter CI regression; optional handler-replay sibling |
| **Near-miss / residual** | `test/audit_poc/HighNearMiss_PoCs.t.sol`, `Campaign2_ResidualPoCs.t.sol` | `PoC_<Story>` / residual contracts | `TOP5-HIGH-CANDIDATES.md`, residuals YAML — **not** ship set |
| **Conservation / property** | `GlobalConservation*.t.sol`, `PropertyInvariants_*.t.sol`, domain fuzzer | `invariant_*` avoided in CX; property/e2e asserts | `proof/residuals/R-global-conservation-*.yaml` |

### 1.2 Ship e2e naming conventions (concrete)

From `MediumE2E_Untrusted.t.sol`:

| Finding ID | Foundry **contract** | Foundry **test** | Submission |
|------------|----------------------|------------------|------------|
| MED-01 | `MED01_InboundNftFreezesPendingDeposits` | `test_E2E_UntrustedNftDump_BlocksMultiplePendingDepositors` | `audit/submissions/MED01-inbound-nft-dos.md` |
| MED-02 | `MED02_BuyerCapturesListedCashflows` | `test_E2E_BuyerGetsPostListingCash_SellerOnlyGetsFixedPrice` | `audit/submissions/MED02-buyer-listing-cash.md` |

**Rules observed:**

1. **Finding ID prefix on contract** (`MED01_`, `MED02_`) so `forge test --match-contract MED01_…` is one-shot for judges.
2. **Story in the name**, not generic `test_bug` — readable in PASS logs.
3. **NatSpec filter notes** on every ship suite: untrusted root, not KI refile, Medium-not-High reasons, trusted roles = setup only.
4. **Witness tables** in submissions + runbooks map step → on-chain assert (nonce, pending balance, revert selector, recovery path).
5. **No product contract edits** for shipped PoCs (stated in SHIP-FREEZE, judge-pack, submissions).
6. **Proof requirements optional** on ship tests (`// Verifies: SW-REQ-…`, `// MCDC …`, `//mcdc:ignore …`) so Specter/MC-DC tooling can bind without owning the narrative.

### 1.3 CX naming conventions

From `counterexamples/README.md` + `scripts/minimize_walk.md`:

| Item | Rule |
|------|------|
| Path | `CX_<ShortName>.t.sol` |
| Contract | `CX_<ShortName>` |
| Test | `test_CX_<…>_…` |
| Header | `@dev Residual: <yaml or submission>` + `Classification: SHIP Medium \| OOS-trust \| …` |
| Style | Self-contained e2e; **no** `invariant_`; ASCII logs only |
| Index row | Always register in `counterexamples/README.md` |

Shipped twins:

- `CX_MED01_InboundNftFreeze` ↔ MED-01  
- `CX_MED02_MidListCash` ↔ MED-02  
- `CX_MED_MutationGuards` ↔ anti-PoC (impact dies without dump / without mid-list pay / after cancel)

### 1.4 Hunt suite ↔ candidate card binding

NULL candidates are first-class deliverables (not silent deletes):

```text
candidates/NULL-VAULT-NAV.md
  → PoC: test/domain_fuzzer/hunt/MED_Hunt_VaultNav.t.sol
  → Log: audit/scratch/hunt-vault-nav.log
  → Forced-angle matrix (H1…Hn) with Class: Null | Known | Approval-class | OOS-trust
```

Example KI composition hunt: `candidates/MED-CANDIDATE-KI25.md` → `MED_Hunt_KI_Angles` / OpsSmoke — **NULL novel Medium**, residual of SECURITY #25.

### 1.5 Other `audit_poc` suite families (non-ship)

| File pattern | Purpose |
|--------------|---------|
| `MED_Hunt_*.t.sol` (also under `audit_poc/` sometimes) | Surface hunts mirrored into domain_fuzzer/hunt |
| `CreativeHighWaves.t.sol`, `Creative_N01_N04.t.sol` | Creative High idea waves → residual `R-creative-high-waves-null` |
| `OpsSmoke_AbiGaps.t.sol` | TrustedSpender/Calls/fund/acceptSale smoke + KI confirmation |
| `MutationGuards_AuthBounds.t.sol` | Anti-PoC / auth mutation catch |
| `PauseLattice.t.sol`, `DustMonetization.t.sol`, … | Residual boards with matching `R-*.yaml` |

**proof.yaml lint:** includes `tare-io__tare-contracts/test/audit_poc/**` (excludes general `test/**` then re-includes audit_poc) so ship PoCs participate in proof tooling without dragging unit suite noise.

---

## 2. Judge-pack / submission pipeline — automation & checklists

### 2.1 Lifecycle (ship set only)

```
1. Hunt waves + vectors (proof/vectors V-*.yaml) dispositioned
2. Medium board → SUBMIT-SET-DECISION.md (ship / park / skip)
3. Writeups → audit/submissions/MED0N-*.md (GH-style)
4. e2e PoCs land in test/audit_poc/MediumE2E_Untrusted.t.sol
5. CX twins + mutation guards in domain_fuzzer/counterexamples/
6. SHIP-FREEZE.md pins SHA + ship set + gists
7. judge-pack/* becomes watson single entry
8. EVIDENCE-BINDINGS.md binds sha256 digests of writeups/PoCs/logs
9. ops-runbooks/* = sponsor-only (not submit)
```

**Authoritative freeze pin (Tare):** `ca5984caef84a9d279afdb130172b14f31337447`  
**Ship set:** MED-01 + MED-02 only · third Medium = 0 · novel High = 0.

### 2.2 Judge-pack contents

Path: `audit/findings/judge-pack/`

| File | Role |
|------|------|
| `README.md` | Single watson entry: ship gates, forge cmds, expected PASS snippet, gist IDs, severity one-liners, trust/KI filters |
| `MED01-runbook.md` | Issue-specific: PoC table, forge, witness table, root-cause checklist, Medium-not-High, not-KI, not-Invalid, fix-window language, decision checklist |
| `MED02-runbook.md` | Same shape for exchange mid-list cash |
| `DEFENSE-CHECKLIST.md` | 10 bullets **before every watson comment reply** |

### 2.3 Decision / freeze checklist artifacts (automation-by-doc)

| Artifact | Gate |
|----------|------|
| `SUBMIT-SET-DECISION.md` | Ship vs park/skip; filter: untrusted · not KI refile · Medium+ · e2e PoC |
| `SHIP-FREEZE.md` | Locked package; no invent; no forge fuzz for revalidation |
| `MEDIUM-HUNT-EXHAUSTION.md` | Full-surface third-Medium = NO |
| `THIRD-MEDIUM-NULL-CERTIFICATE.md` | Sealed null certificate (ADHD J5) |
| `LEAD-JUDGE-PREBUTTAL.md` | Pitch → refuse-code table |
| `DUAL-TRACK-SEVERITY-LEDGER.md` | Track A = ship only; Track B = refuse residuals |
| `EVIDENCE-BINDINGS.md` | Pin + paths + sha256 + gist IDs + recompute recipe |
| `CAMPAIGN-EXIT-MEMO.md` | HARD STOP reopen criteria |
| `SECURITY-MD-1-31-CHECKBOX.md` | KI surface checklist |
| `ANTI-POC-MUTATION-MAP.md` | Which audit_poc would fail if a require were deleted |

### 2.4 Reproducible judge commands (pattern)

```bash
cd tare-io__tare-contracts

# One-shot both shipped Mediums
forge test --match-contract \
  'MED01_InboundNftFreezesPendingDeposits|MED02_BuyerCapturesListedCashflows' -vv

# Optional CX twins
forge test --match-path 'test/domain_fuzzer/counterexamples/CX_MED01*' -vv
forge test --match-path 'test/domain_fuzzer/counterexamples/CX_MED02*' -vv

# Freeze revalidation = e2e only (explicitly no long fuzz)
```

Expected PASS logged to `audit/scratch/judge-pack-med-pass.log`.

### 2.5 Submission body skeleton (from MED01/MED02)

Every ship writeup uses the same sections:

1. **Summary** (one bold sentence: attacker → effect)  
2. **Root Cause** (code anchors + GH blob links at pin)  
3. **Internal / External Pre-conditions**  
4. **Attack Path** (numbered)  
5. **Impact** (severity band + not-High + not-trusted-malice + not-KI-refile)  
6. **PoC** (path, contract, forge, witness table, “no product edits”)  
7. **Mitigation**  

### 2.6 Secret gist policy

- Gists embed **README + PoC test only** (no full report, no KI yaml).  
- In-repo suite is authoritative if gist inaccessible.  
- SSV Immunefi pack mirrors this: `docs/audit/immunefi/poc-gists/sec-ssv-0N/` + form-description / form-poc split.

### 2.7 Ops-runbooks vs judge-pack (do not conflate)

| Track | Audience | Content |
|-------|----------|---------|
| `judge-pack/` | Watson / lead judges | Severity defense, forge, filter pass |
| `ops-runbooks/` | Protocol ops | Symptoms, alert → recovery (`updateNav`, cancel/reprice), CX replay |

Ops README hard-bans inventing a third Medium from telemetry.

### 2.8 What is *not* automated (honest limits)

- No genetic DDMin in Solidity; hand minimize ≤64 walk steps.  
- Freeze revalidation deliberately **disables** long invariant fuzz.  
- Residual reopen requires matching `reopen_if` assumption, not vibes.  
- Vector triple-check is human/agent ledger (`audit/scratch/vector-triple-check.md`), not a CI gate alone.

---

## 3. Minimize-walk / evidence patterns

### 3.1 Tooling chain

| Piece | Path |
|-------|------|
| Operator guide | `scripts/minimize_walk.md` |
| Campaign doc | `audit/findings/DOMAIN-FUZZER-MINIMIZER.md` |
| Recorder lib | `test/domain_fuzzer/tools/WalkRecorder.sol` (+ unit tests) |
| Handler hooks | `TareDomainHandler` — on `ghostCheckFailures++` → `dumpWalk` |
| Destination | `test/domain_fuzzer/counterexamples/CX_*.t.sol` |
| Scratch logs | `audit/scratch/*-run*.log`, `walk-dump.log`, `minimizer-tool-run.log` |

### 3.2 Dump capture recipe

```bash
cd tare-io__tare-contracts
forge test --match-test '<failing_test>' -vv 2>&1 | tee ../audit/scratch/walk-dump.log
```

Look for:

```text
=== WALK DUMP begin ===
reason: ghost-fail:<tag>
--- chronological retained window ---
--- REPLAY SKETCH (handler calls; seeds as recorded) ---
handler.u_requestDeposit(/*seed0=*/…, /*seed1=*/…);
=== WALK DUMP end ===
```

Ring buffer: **last 64 steps** (`WalkRecorder.CAP`). Prefer lethal **suffix**.

### 3.3 Hand-minimization checklist (from minimize_walk.md)

- [ ] Dump at `-vv` with full REPLAY SKETCH  
- [ ] Replay fails on **fresh** fixture  
- [ ] Binary-search delete prefix, then middle no-ops  
- [ ] Replace handler calls with **direct protocol calls** (role-explicit)  
- [ ] Classify: harness bug vs product vs OOS-trust residual  
- [ ] Write `CX_*` + residual link + README index row  
- [ ] **Not** a multi-hour invariant re-run  

### 3.4 Classification before claiming High

Do **not** promote Lazy-IM dilution or known MED residuals to High solely because a dump printed. Classifications used in CX index:

| Classification | Meaning |
|----------------|---------|
| **SHIP Medium** | In ship set |
| **Mutation-kill** | Anti-PoC control |
| **OOS-trust residual** | Needs trusted IM/PM/… |
| **MED-01 amplify / Low-ops** | Same root as shipped finding |
| **Approval-class** | 7540 operator / voluntary grant |
| **Ops residual** | Integrator/view/ops |

### 3.5 Evidence binding patterns (scratch + digests)

**Log naming conventions under `audit/scratch/`:**

| Pattern | Use |
|---------|-----|
| `judge-pack-med-pass.log` | Freeze PASS for ship e2e |
| `medium-e2e-run{1,2}.log` | Dual historical PASS |
| `campaign2-pocs-run{1,2}.log` / `campaign2-all-pocs-final.log` | Campaign batch |
| `hunt-<surface>.log` | Per-surface MED hunt |
| `domain-fuzzer-*.log` | Suite family runs |
| `a4-mutation-guards.log` | Anti-PoC mutation suite |
| `vector-dispositions.md` | Full V-* disposition table |
| `high-null-exhaustion.md` | Null High package |
| `top10-evidence/*` | Per-card evidence pack |

**J2 digest bind:** `EVIDENCE-BINDINGS.md` stores `sha256` of writeups, MediumE2E file, CX files, PASS log, SECURITY.md + recompute `shasum -a 256` recipe.

### 3.6 Anti-PoC / mutation evidence

`ANTI-POC-MUTATION-MAP.md` tags each money mutator:

- **AUTH-CAUGHT** / **INV-CAUGHT** / **HAPPY-ONLY** / **UNREACHED** / **BLIND SPOT**  
- Oracle surface restricted to `test/audit_poc/*.sol` (deliberately not unit tests).  
- `CX_MED_MutationGuards` + `MutationGuards_AuthBounds.t.sol` kill false positives by showing impact requires the claimed path.

---

## 4. Residual risk / known issues ↔ tests

### 4.1 Disposition taxonomy (vectors)

From `audit/scratch/vector-dispositions.md` + STATUS:

| Disposition | Meaning | Typical test outcome |
|-------------|---------|----------------------|
| **closed-null** | Surface forced; no novel bug | Hunt suite PASS with “no impact” asserts |
| **closed-ki** | Maps to SECURITY.md #N | PoC may **demonstrate** KI (for regression), not ship as novel |
| **closed-oos** | Out of scope / weird token / etc. | Documented only |
| **residual** | Interesting leftover, not ship High | CX or residual e2e; `R-*.yaml` |

Campaign mix (Tare freeze): closed-null 38 · closed-ki 22 · closed-oos 8 · residual 2 · novel clean High **0**.

### 4.2 Vector YAML ↔ KI / residual links

Example `proof/vectors/V-trusted-spender-max-allowance.yaml`:

```yaml
status: closed-ki
related_known_issues:
  - KI-SECURITY-12
related_residuals:
  - R-ops-smoke-trusted-spender
close_note: |
  Known SECURITY #12 ... OpsSmoke_AbiGaps ... Not novel High.
```

**Rule:** tests can **confirm** a known issue (smoke that max allowance never decrements; untrusted cannot execute) without becoming a submission.

### 4.3 Known-issue YAML schema (`proof/known-issues/`)

Fields used: `id`, `title`, `description`, `commands` (forge path), `source_vector`, `severity`, `affected_api`, `release_disposition: ship_with_known_issue`, `status`, `mitigation`.

Example commands bind tests:

```yaml
commands:
  - cd tare-io__tare-contracts && forge test --match-path 'test/audit_poc/OpsSmoke_AbiGaps.t.sol' -vv
```

### 4.4 Residual YAML schema + refuse index

`proof/residuals/R-*.yaml` fields of interest:

| Field | Role |
|-------|------|
| `status: closed` | Frozen under pin |
| `kill_number` / `kill_domain` / `kill_method` | What was exercised |
| `sample_table` | Numeric / scenario evidence |
| `source_vector` | Back-link to `V-*` |
| `do_not_refile_as` | Forbidden claim phrasing |
| `reopen_if[].assumption` | **Only** reopen gate |

`proof/residuals/_INDEX.md` maps every residual to a **refuse_code**:

`EXHAUSTED_NULL` · `OOS_TRUST` · `KNOWN_ISSUE` · `APPROVAL_CLASS` · `MED01_AMPLIFY` · `MED02_TWIN` · `LOW_SELF_HELP` · `INTEGRATOR_VIEW` · `GUARDIAN_ROOT` · `NO_UNTRUSTED_ROOT` · `DUPLICATE_SHIP`

**Anti-dilution procedure:**

1. Subagent claims “new Medium/High” → match residual index + `do_not_refile_as`.  
2. If refuse_code hits → park.  
3. Reopen only if `reopen_if.assumption` is falsified.  
4. Never merge Track B residual into Track A ship set.

### 4.5 Ship findings vs residual “amplify”

- Nav-batch restart under inbound NFT = **MED-01 amplify** (`MED01-NAVBATCH-AMPLIFY.md`, `CX_NavBatchRestart`) — **same finding**, not GH #3.  
- Multi-loan offer cash = **MED02_TWIN** (`R-multiloan-offer-cash`) — do not file third Medium.  
- HighNearMiss PoCs **prove impact paths** but NatSpec explains why they fail the clean High bar (approval-class, KI, trusted gate).

### 4.6 Trust filter (global)

From `README-AUDIT.md` / PROGRAM-RULES:

- Malicious Guardian/Admin/Servicer/Originator/PM/IM/CA → **invalid** unless **cross-loan** harm.  
- Investor identified by NFT ownership can be untrusted.  
- SECURITY.md #1–31: do not refile without **new angle**.

Tests encode this: ship e2e attackers are NFT holders / named buyers; trusted roles only bootstrap or honest recovery.

---

## 5. Five concrete techniques for SSV

Mapped from Tare pipeline + existing SSV Immunefi/Specter artifacts.

### Technique 1 — Ship-e2e + CX twin + mutation kill (PoC packaging)

**Tare pattern:** `MED0N_*` contract in `test/audit_poc/` + `CX_MED0N_*` + `CX_MED_MutationGuards` proving impact dies without the claimed step.

**SSV application:**

| Artifact | Suggested path |
|----------|----------------|
| Ship e2e | `test/integration/audit/sec-ssv-0N-*.test.ts` (already used) |
| CX twin | Minimal Hardhat/Foundry case: few steps, direct module calls, no fixture noise |
| Mutation guards | Variants: no sticky EB update; EB refresh before fee epoch; cancel unstake mid-path — expect **no** fee undercharge / no phantom vUnits |

**Naming:** keep ID in contract/file (`sec-ssv-05-…`, `CX_SSV05_StickyEB`) so `npx hardhat test --grep SEC-SSV-05` / forge match is judge-one-shot.

**Evidence bind:** sha256 of report + PoC + PASS log (mirror `EVIDENCE-BINDINGS.md`); secret gist = README + test only (`docs/audit/immunefi/poc-gists/`).

### Technique 2 — Forced-angle NULL certificates instead of silent abandon

**Tare pattern:** `MED_Hunt_*.t.sol` + `candidates/NULL-*.md` with H1…Hn matrix (Observed · Class · Novel?).

**SSV application:**

For each residual after SEC-SSV-01/03/05 ship:

| Surface | Force angles | Expected class if clean |
|---------|--------------|-------------------------|
| Dual cluster SSV vs ETH migration | fee index cross-contaminate; refund skew; reactivate wrong version | Null or known migration note |
| Oracle quorum / commitRoot | non-monotonic block; double-hash leaf malleation; quorum mid-stake | Null / OOS if needs malicious oracle majority |
| Liquidation | min collateral edge; vUnit ceil/floor dust harvest | Dust residual → LOW_SELF_HELP style |
| cSSV transfer reward settle | transfer-hook reentrancy; index skip | Null if nonReentrant + settle-before-transfer holds |

Write `candidates/NULL-SSV-<surface>.md` + log under `audit/scratch/` so reopen requires **new root**, not re-running the same matrix.

### Technique 3 — Residual refuse codes + KI yaml (anti-dilution)

**Tare pattern:** `proof/residuals/_INDEX.md` refuse enum + vectors with `related_known-issues` / `related_residuals`.

**SSV application:**

1. Encode known/out-of-scope items as `proof/known-issues/SEC-SSV-0N.yaml` (already for 01/03/05) **and** closed residuals for near-misses (e.g. Quantstamp SSV-4 overlap on SEC-SSV-03).  
2. Assign refuse codes when parking:

| Code | SSV example |
|------|-------------|
| `KNOWN_ISSUE` | Documented fee precision / migration notes |
| `OOS_TRUST` | Malicious DAO owner / majority oracle |
| `APPROVAL_CLASS` | Operator owner voluntary fee change footguns that are “user error” |
| `DUPLICATE_SHIP` | Second writeup of sticky-EB under different name |
| `EXHAUSTED_NULL` | Specter plan cells that executed and conserved ETH |

3. Every vector close note should name the **test command** that forced the surface (like OpsSmoke → KI-12).

### Technique 4 — Judge-pack + dual-track severity (watson hygiene)

**Tare pattern:** `judge-pack/README` + per-issue runbook + `DEFENSE-CHECKLIST` + dual-track ledger (ship vs refuse).

**SSV application (Immunefi / private review):**

```text
docs/audit/immunefi/          # already: form description + form poc + full report
+ judge-pack style:
  - one README with forge/hardhat one-shot for all three
  - SEC-SSV-05-runbook: High-not-Critical, sticky-EB population preconditions
  - DEFENSE-CHECKLIST: not KI refile; not “managers should refresh EB”; not dual-cluster design only
```

Pre-submit checklist already in `docs/audit/immunefi/README.md` — extend with:

- [ ] Untrusted / semi-trusted root stated (operator owner vs network)  
- [ ] Medium/High band defense (recovery path caps severity where applicable)  
- [ ] Explicit non-comparisons to closed residuals  
- [ ] Pin commit + PASS log path  

### Technique 5 — Specter campaigns as conservation ghosts + skip-budget honesty

**Tare pattern:** domain fuzzer G0–G9 ghosts; walk dump on fail; campaign exit when 0 novel High; **ADHD Specter validation** against false-green.

**SSV application** (from `docs/audit/ADHD-specter-framework-validation.md` + Tare ghosts):

| Ghost / gate | SSV analogue |
|--------------|--------------|
| Cash conservation G* | `cluster.balance + operator earnings + DAO + staking rewards ≤ contract ETH` (accounting identity) |
| Soft `balance ≥ liabilities` never fails underburn | Require **exact** fee settlement asserts, not only ≥ |
| Skip-as-green | `missingHandler → skip` must not count as PASS; publish skip budget |
| Sticky grammar offline-only | Bind sticky-EB tokens to **live** `updateClusterBalance` / fee charge path (no mock-root for ORC paths) |
| Canary / mutation kill-switch | Inject ClusterLib fee fault → suite must go **red** |
| Walk dump → CX | On Specter invariant fail, record action tags (registerValidator, updateEB, withdraw, liquidate, stake) → minimize to `CX_SSV_*` |

**Do not** treat plan-hygiene campaigns (metadata-only) as residual closure; residual YAML should list `kill_method: specter-live-runPlan` only when handlers executed.

---

## 6. Quick reference — forge / hardhat one-liners

### Tare (corpus)

```bash
# Ship Mediums
cd /workspace/.learn/2026-07-tare-sherlock-audit/tare-io__tare-contracts
forge test --match-contract \
  'MED01_InboundNftFreezesPendingDeposits|MED02_BuyerCapturesListedCashflows' -vv

# All CX
forge test --match-path 'test/domain_fuzzer/counterexamples/*' -vv

# Walk recorder unit
forge test --match-test 'test_WalkRecorder' -vv

# Proof-oriented audit_poc subset (from proof.yaml)
forge test --match-path 'test/audit_poc/*' --fuzz-runs 1
```

### SSV (this monorepo)

```bash
npx hardhat test \
  test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts \
  test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```

Staging copies of gist PoCs: `docs/audit/immunefi/poc-gists/sec-ssv-0N/`.

---

## 7. Adoption checklist for a new SSV finding

1. [ ] Forced-angle hunt suite or Specter cells exercised; log under scratch  
2. [ ] Disposition: novel vs `KNOWN_ISSUE` / `OOS_TRUST` / amplify of existing  
3. [ ] Ship e2e with ID in name + witness table  
4. [ ] CX twin minimized; mutation variants kill impact off-path  
5. [ ] Submission body (Summary → Mitigation) + secret gist (test only)  
6. [ ] Judge/runbook: severity band, not-KI, untrusted root, fix-window language  
7. [ ] Residual YAML for near-misses with `do_not_refile_as` + `reopen_if`  
8. [ ] Evidence bind: pin SHA + sha256 of report/PoC/PASS log  
9. [ ] Freeze: do not invent siblings to hit a quota  

---

## 8. Source index (deep reads)

| Topic | Primary file |
|-------|--------------|
| Status / exit | `audit/STATUS.md`, `audit/findings/SHIP-FREEZE.md`, `CAMPAIGN-EXIT-MEMO.md` |
| Judge entry | `audit/findings/judge-pack/README.md` |
| Submit decision | `audit/findings/SUBMIT-SET-DECISION.md` |
| Evidence digests | `audit/findings/EVIDENCE-BINDINGS.md` |
| Residuals | `proof/residuals/_INDEX.md` |
| Minimize | `scripts/minimize_walk.md`, `audit/findings/DOMAIN-FUZZER-MINIMIZER.md` |
| CX index | `tare-io__tare-contracts/test/domain_fuzzer/counterexamples/README.md` |
| Anti-PoC map | `audit/findings/ANTI-POC-MUTATION-MAP.md` |
| Vector dispositions | `audit/scratch/vector-dispositions.md` |
| Ops vs judge | `audit/findings/ops-runbooks/README.md` |
| SSV Immunefi pack | `/workspace/docs/audit/immunefi/README.md` |
| Specter honesty | `/workspace/docs/audit/ADHD-specter-framework-validation.md` |
| SSV shape index | `/workspace/docs/audit/proof-role-signal-extension-patterns.md` |
