# ADHD memo — Validate SSV Specter + pen-test framework

**Role:** `adhd` (explicit opt-in)  
**Pack:** `suite-exhaustion`  
**Mode:** `full` (5 isolated diverge frames → critic)  
**Date:** 2026-07-22  
**Evidence class:** **review** (not a shipped product finding)  
**Actor:** agent:adhd  

> **Round 2 (post-Tare port):** see [ADHD-specter-round2-post-tare.md](./ADHD-specter-round2-post-tare.md) — re-ran suite-exhaustion; fixed skip-budget defeat, hollow ghosts, executeSample alpha-sort collapse, contaminated fail-mass green.  

## 1. Brief

**Problem P:** Point the ADHD role at `tools/ssv-specter` + `test/pentest` and **validate** whether this specialized pen-test stack is honest, load-bearing, and capable of finding *novel* issues (not just re-labeling SEC-SSV-01..05).

**Stakes:** False green before upgrade/mainnet audit wastes the whole specialized-tool thesis; skip-padded CI looks like coverage.

**Isolation:** Five parallel subagents (competitor, inversion, remove-assumption, speedrunner, 3am-on-call); no shared diverge context.

**Empirical anchors (post-diverge critic input):**
- Specter offline self-test: **OK**
- Plan matrix: **18 angles → 149 cells** (full product)
- Catalog vs handlers: **17/18 wired; `VAL-SET-SHAPE` MISSING**
- Campaigns largely assert **plan hygiene / metadata**; few call `runPlan` / `defaultHandlers`
- Sticky campaign: **offline twin + grammar well-formedness**, not token→tx binding
- Composition campaign: **paper pairs**, not ordered live A→B on one World

---

## 2. Wide set (clusters)

Scores: weighted `0.35*N + 0.40*V + 0.25*F` on novelty / viability / fit (0–10 each).

### Cluster A — False-green / skip theater
| Idea | N | V | F | W | Source |
|------|---|---|---|---|--------|
| Skip-as-green: missingHandler→skip, all-skip rollup ≠ fail; campaigns never execute handlers | 8 | 10 | 10 | **9.3** | speedrunner |
| Treat skip/TODO as blindspot debt with SLA; pass rate excludes skip-padding | 7 | 10 | 9 | **8.7** | remove-assumption |
| 3am: upgrade-mode missingHandler=fail + publish skip budget as sign-off artifact | 6 | 10 | 10 | **8.5** | 3am |
| Composition pairs are labels only — never run A then B on one World | 8 | 9 | 9 | **8.65** | competitor/speedrunner |

### Cluster B — Oracle honesty (shadow / SPEC / chain)
| Idea | N | V | F | W | Source |
|------|---|---|---|---|--------|
| Shadow clones SPEC/code so shared wrong math never alerts — need 3rd oracle or bytecode-derived | 9 | 7 | 9 | **8.2** | competitor |
| Mandatory shadow↔chain diff every live step | 7 | 8 | 10 | **8.15** | inversion/3am |
| Soft conservation `balance ≥ liabilities` never fails underburn | 8 | 8 | 8 | **8.0** | speedrunner |
| Three-way SPEC×shadow×chain split | 8 | 6 | 9 | **7.55** | remove-assumption |

### Cluster C — Binding offline instruments to chain
| Idea | N | V | F | W | Source |
|------|---|---|---|---|--------|
| Sticky grammar offline-only; no token→tx interpreter | 7 | 9 | 10 | **8.55** | speedrunner/competitor |
| Expand grammar + bind every expanded path | 6 | 7 | 9 | **7.15** | inversion |
| Mock-root bypasses real commitRoot/quorum path | 8 | 8 | 9 | **8.25** | speedrunner/competitor |
| Stake-dynamic oracle coalitions (cSSV mid-vote) | 8 | 6 | 8 | **7.2** | inversion |

### Cluster D — Worlds & multi-cluster physics
| Idea | N | V | F | W | Source |
|------|---|---|---|---|--------|
| Contaminated fixtures (sticky empty, dual denom, mid-cooldown) | 7 | 8 | 9 | **7.9** | inversion |
| Shared-operator multi-cluster contamination world | 9 | 6 | 8 | **7.55** | remove-assumption |
| Cumulative pack/floor dust over long MINE×multi-op (not single residue) | 8 | 6 | 8 | **7.2** | competitor |

### Cluster E — Trust / regression meta-tests
| Idea | N | V | F | W | Source |
|------|---|---|---|---|--------|
| Break-glass canary: inject ClusterLib fault, require suite red | 9 | 8 | 10 | **8.85** | 3am |
| Historical dig replay: pre-fix commit must go red under Specter | 8 | 5 | 9 | **7.1** | 3am |
| Campaign 06 rebind to live KI reproducers not catalog tags | 6 | 9 | 9 | **8.0** | 3am |
| ABI/upgrade-storage mined angles (drop catalog completeness) | 9 | 5 | 7 | **6.9** | remove-assumption |

---

## 3. Converge

### Shortlist
1. **★ Skip-budget honesty + execute-or-fail matrix** — Cluster A (W≈9.3)  
2. **Shadow-diff gate on every live step** — Cluster B (W≈8.2)  
3. **Sticky token→tx binding + ban mock-root for ORC paths** — Cluster C (W≈8.5)  
4. **Canary / mutation kill-switch** — Cluster E (W≈8.85)

### ★ pick

**Framework validation mode: “honest executor.”**  
CI must (1) fail if catalog angles lack handlers, (2) fail if skip-rate exceeds budget when `SPECTER_STRICT=1`, (3) require at least one live cell per surface to call `runPlan`/`defaultHandlers`, (4) attach shadow-ledger compare on cluster fee steps, (5) ship a canary that proves a *wrong* shadow formula fails tests.

This validates the framework *as a detector*, not as a documentation generator.

### Traps (attractive but broken)
| Trap | Why discard / reclassify |
|------|---------------------------|
| “Just run more Echidna on the same suite” | Pack ban-list; doesn’t fix false-green |
| Invent new Medium from SEC-SSV refile | No new root; ADHD must not file severity |
| Infinite residue×path×coalition grid | Unscoped combinatorics; cap holes ≤5 |
| Soft conservation alone as “economic security” | Explicitly allows orphan watermark; underburn slips |
| Maximalist 3-oracle SPEC NLP extraction this week | Low viability; stage after shadow-diff works |

---

## 4. Focus (top 3 deepened)

### ★1 — Honest executor (skip / wiring / runPlan)
**Sketch:** Add `test/pentest/validation/framework-honesty.test.ts` that imports `ANGLES` + `defaultHandlers` + `handledAngleIds()`. Fail if any angle id missing. Parse or instrument runner with `strictNoSkip`. Change campaign smoke so *at least one* cell per campaign invokes handler (or mark campaign `plan-only` explicitly and exclude from `test:pentest` strict job). Publish JSON report `{angles, wired, missing, skipBudget}`.

**Load-bearing risk:** Handlers that “skip because fixture hard” will fail CI until fixed — good, but needs short-term skip allowlist with expiry.

**First step:** Wire validation test for missing `VAL-SET-SHAPE` + catalog completeness.

**Children:** (a) per-campaign execute quota, (b) skip allowlist YAML, (c) CI job `test:pentest:strict`.

### 2 — Mandatory shadow↔chain on live cluster steps
**Sketch:** After deposit/withdraw/liquidate fee settlement, read balances/vUnits from harness and compare to `shadowEthFeeBurn` / packing checks. Fail on mismatch. Start with harness unit paths already used in campaign 01.

**Load-bearing risk:** Shadow may lag intentional contract quirks → false red. Mitigate with documented allowlist deltas.

**First step:** One test: advance fee indices, settle once, assert shadow usage == measured balance drop (within documented packing).

**Children:** twin-diff after migrate; SSV legacy burn shadow; staking accEthPerShare shadow.

### 3 — Sticky token interpreter + real oracle path
**Sketch:** Map `REG|EMPTY|MIGRATE|EB_*|MINE` to harness calls; ban `mockSetEBRoot` in ORC-* handlers when `SPECTER_STRICT=1`; drive `boundaryCoalitions` on live `commitRoot`.

**Load-bearing risk:** Heavy fixtures; flaky block timing.

**First step:** Implement `interpretStickyPath` for REG→EB_HIGH→EMPTY→MIGRATE offline twin already green; one live path for ETH empty reset.

**Children:** multi-cluster sticky; fee-exec interleaved; stake-weight mid-vote.

---

## 5. Provocation (wildcard)

**Instrument coupling bus:** precision lattice amounts *feed* sticky grammar *while* oracle-coalition reweights mid-path — a single composed campaign no industry fuzzer schedules. Only after ★1–3; otherwise it’s theater.

---

## 6. Handoff

| Item | Next |
|------|------|
| ★ Honest executor + canary | **This session implements validation tests** → then **coverage**/CI |
| Shadow-diff on live steps | **security** / hunt execute (PoC quality) after gate exists |
| Sticky live binding | **attack-composition-audit** style sequencing |
| Do **not** open new product KIs from this memo alone | residual/review only |

**Artifact path:** `docs/audit/ADHD-specter-framework-validation.md`  
**Implemented follow-through:** `test/pentest/validation/framework-honesty.test.ts`

---

## Verdict (validation)

| Claim | Status |
|-------|--------|
| Specter offline models are self-consistent | **PASS** (self-test + 30 mocha) |
| Specialized search structure is real (sticky/lattice/coalition/asymmetry) | **PASS** (instruments exist & unit-locked) |
| Framework *executes* the 149-cell matrix against chain | **FAIL / incomplete** — plan theater dominant |
| Skip paths cannot false-green CI | **FAIL** — skip default; VAL-SET-SHAPE unwired |
| Would detect novel accounting bug beyond KI echo | **UNPROVEN** until shadow-diff + canary red-team |

**Overall:** The framework is a **strong specialized *planning and modeling* layer**, currently a **weak specialized *detection* layer**. ADHD ★ pick is to close that gap with honesty gates, not more catalog prose.

---

## Follow-through (executed — no corner-cutting)

All ten actions from the ADHD ★ pick / top-10 list were implemented with parallel subagents:

| Action | Delivery |
|--------|----------|
| Honest executor | `execute.ts`, campaigns 01–05 call `executeSample` / live A→B |
| Skip budgets | `runner.ts` + `SPECTER_STRICT` defaults |
| Shadow-diff | `shadow-diff.ts` + cluster deposit/withdraw |
| Sticky live | `sticky-live.ts` + interpreter; 6/6 paths live, SEC-SSV-05 on-chain |
| Oracle strict | real `commitRoot` path when full network present |
| Composition | campaign 05 ordered pairs on one world |
| Contaminated | `contaminated.ts` + campaign 07 |
| Canary | `validation/canary-detector.test.ts` |
| KI live | campaign 06 repros SEC-SSV-01..05 |
| Coupling | `coupling/bus.ts` + campaign 08 |

**Verification:** `npm run test:pentest` → **308 passing**.
