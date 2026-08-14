# ADHD memo — PARTIAL residual confidence (honest)

**Role:** `adhd` (explicit opt-in)  
**Pack:** `suite-exhaustion` applied to **product residual confidence**, not framework theater  
**Question:** How confident should we be that PARTIAL (SSV remove-one sticky → migrate overstate) is (1) real, (2) unfixed by #614, (3) live, (4) worth a separate Med report?  
**Date:** 2026-07-22  
**Actor:** agent:adhd  
**Evidence class:** review + executed honesty gates (not a new High invent)

Isolation: five diverge frames → critic. No shared “we want to submit” prior in diverge.

---

## 0. Empirical anchors (ran this session)

| Anchor | Result |
|--------|--------|
| Live etch CONTROL empty → earnings 0 | **PASS** (hotfix empty works) |
| Live etch PARTIAL 2×64 → ~2× unit overstate + withdraw | **PASS** |
| Live etch PARTIAL MAX 2×2048 → ratio_bps 20000 | **PASS** |
| PRODUCTION E2E PARTIAL (legacy upgrade + real root + production withdraw) | **PASS** |
| **ADHD CONTROL:** rescale sticky after partial → honest deviation only | **PASS** (new) |
| **ADHD CONTRAPOSITIVE:** zero sticky at migrate → 0 op deviation | **PASS** (new) |
| **ADHD ECONOMIC:** 4 ops each get 30k deviation; committee mass 3× honest | **PASS** (new) |
| PR #614 order-regression: *“guard does NOT zero when vCount=1”* | **Documented intentional** |
| Empty-05 Immunefi close as #614 prior knowledge | **Accepted** (external) |

Commands:

```bash
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts

NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
  --grep "ADHD|PARTIAL"
# → honesty gates + PARTIAL green
```

---

## 1. Diverge frames (isolated)

### Frame A — Competitor (find holes in our claim)

| Attack on our confidence | Score (how deadly) | Mitigant |
|--------------------------|--------------------|----------|
| Same internal ticket as empty → auto-duplicate | **9/10** | Only they know; we cannot disprove |
| Absolute wei at default fee is dust → not Med | **7/10** | Scale table; still Linear in N×blocks×fee; borderline Med |
| Owner can `updateClusterBalance` before migrate | **6/10** | CONTROL proves that kills excess; still protocol allows skip |
| No mainnet population of multi-val unmigrated SSV | **8/10** | **Unproven this session** — biggest live-impact hole |
| Etch ≠ fork of real mainnet state | **4/10** | Codehash locked; fork would help optics not logic |

**Competitor verdict:** Mechanism hard to kill; **bounty novelty + live population** easy to kill.

### Frame B — Inversion (assume we are wrong)

If PARTIAL is *not* a bug, then either:

1. Spec wants sticky EB across partial remove on SSV (carry full EB until oracle), or  
2. Migrate is supposed to inject full sticky − baseline even when sticky is stale for remaining count.

#614 tests **require** deviation inject at vCount=1 with explicit EB — that is *correct* when EB is true. Bug is only when sticky is **stale relative to remaining validators**. Inversion fails unless we prove “sticky after partial is always intentional and always accurate” — false once a validator leaves without EB refresh.

**Inversion verdict:** Cannot invert to “not a bug” without denying staleness.

### Frame C — Remove assumption

| Dropped assumption | What remains |
|--------------------|--------------|
| Drop “empty High still shippable” | PARTIAL only — residual incomplete fix |
| Drop “Immunefi will pay” | Mechanism still real on live code |
| Drop “attacker needs private ops” | Overstated units still inflate shared fee accounting / op earnings |
| Drop “mockSetClusterVUnits” | PRODUCTION E2E PARTIAL still uses real oracle root |
| Drop “live population exists” | Lab residual only → demote *live urgency*, not code path |

**Remove-assumption verdict:** Code path survives; **ship decision does not** without population or novelty clearance.

### Frame D — Speedrunner (fastest kill of false confidence)

1. Read #614: only `vc==0` → **not fixed**.  
2. CONTROL rescale → excess dies → **root is missing scale on remove**.  
3. CONTRAPOSITIVE zero sticky → **migrate not universally broken**.  
4. Team close letter only cites empty → **different claim surface than closed report**.  
5. Dust wei table → **don’t claim High**.

**Speedrunner ★:** Confidence on **real incomplete fix** is high; confidence on **second payout** is low until population + explicit non-duplicate framing.

### Frame E — 3am-on-call (what fails in production narrative)

- If zero unmigrated SSV clusters with vc≥2: **no operational fire**, residual is historical/lab.  
- If oracle always refreshes EB after every remove: **window tiny**.  
- If they reply “known residual of #614”: **report dies** regardless of PoC quality.

**3am verdict:** Have a **refuse path** ready (`KNOWN_ISSUE` / incomplete-fix residual of closed High) — do not polish for hope.

---

## 2. Converge (critic)

### Wide set scored (N novelty / V viability / F fit) → W = 0.35N+0.40V+0.25F

| Idea | N | V | F | W | Keep? |
|------|---|---|---|---|-------|
| Mechanism real on live hotfix code | 4 | 10 | 10 | **7.9** | **Yes** — lock |
| Incomplete vs #614 empty-only fix | 6 | 9 | 10 | **8.2** | **Yes** — lock |
| CONTROL + CONTRAPOSITIVE kill false roots | 5 | 10 | 10 | **8.25** | **Yes** — shipped this session |
| Separate Med Immunefi report for PARTIAL | 5 | 5 | 7 | **5.5** | **Maybe** — gated |
| Claim High again on PARTIAL | 2 | 2 | 3 | **2.25** | **No** — trap |
| Refile empty as still live | 1 | 1 | 1 | **1.0** | **No** — trap |
| Mainnet population scan for SSV vc≥2 | 6 | 8 | 9 | **7.55** | **DONE — 11 SSV vc≥2** |
| Multi-week $ impact at MAX_EB×4 ops | 4 | 8 | 8 | **6.6** | **Yes** — severity pin |

### ★ pick (honest confidence statement)

**Lock:** PARTIAL is a **real, live-bytecode residual** of incomplete #614 remediation (empty fixed; partial not scaled). CONTROL and CONTRAPOSITIVE make the root unarguable as code behavior.

**Do not lock:** PARTIAL is a **payable novel Med** until (a) SSV-cluster population supports realism and (b) program doesn’t treat it as same prior-knowledge bucket.

### Traps discarded

| Trap | Why |
|------|-----|
| “ADHD proves we should resubmit High” | Empty High closed correctly; PARTIAL ≠ empty |
| “More PoCs on empty path” | Prior knowledge; wastes cycles |
| “Etch failure means not live” | Empty CONTROL on same etch proves code identity |
| “Owner can always refresh EB so no bug” | Optional self-help ≠ protocol enforces scale |

---

## 3. Focus (top 3)

### ★1 — Mechanism locked (done)

- Live modules + #614 intentional vc=1 path  
- ADHD CONTROL / CONTRAPOSITIVE / ECONOMIC gates green  

### 2 — Severity pin (next)

- Publish wei table: 4 ops × MAX sticky geometry × ~7d blocks at default fee  
- If still dust → confidence on **Med** drops to Low residual  

### 3 — Live realism / novelty (next)

- Scan mainnet for unmigrated SSV clusters with `validatorCount ≥ 2`  
- If zero → lab-only residual; do not sell live urgency  
- If non-zero → confidence on operational residual jumps  

---

## 4. Honest confidence dial (post-ADHD)

| Question | Confidence | ADHD note |
|----------|------------|-----------|
| Is PARTIAL real on hotfix code? | **95%+** | CONTROL/CONTRAPOSITIVE + live etch |
| Is it fixed by #614 as shipped? | **95%+** no | Empty-only; their own vc=1 test |
| Is it the same as closed empty High? | **Mechanism family yes; claim surface no** | Different precondition (vc>0) |
| Will a second report pay? | **30–50%** | Prior-knowledge risk dominates |
| Is it Med not Low? | **60–75%** | Population YES; absolute wei still borderline |
| Should we claim High? | **~0%** | Trap |

---

## 5. Handoff

| Item | Action |
|------|--------|
| ADHD honesty tests | **Landed** in `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` |
| Residual YAML | Keep `R-sec-ssv-05-partial-live-open` as incomplete-fix residual; reopen only on scale-on-partial-remove or migrate reject |
| Submit empty High again | **Forbidden** |
| Submit PARTIAL Med | Only after population scan + economic pin + anti-#614-duplicate framing |
| Better independent case | SEC-SSV-03 if not SSV-4 listed |

**Do not invent a new KI id from this ADHD pass alone.**

---

## Verdict

ADHD suite-exhaustion on PARTIAL confidence:

| Claim | Status |
|-------|--------|
| False confidence that empty is still shippable | **KILLED** |
| False confidence that PARTIAL is fixed | **KILLED** |
| False confidence that migrate is “always wrong” | **KILLED** (CONTROL/CONTRAPOSITIVE) |
| Confidence PARTIAL is real incomplete fix on live code | **HIGH / locked** |
| Confidence PARTIAL is a strong independent bounty | **RAISED** — population 11 SSV vc≥2; still program prior-knowledge risk |

**Overall:** We can be **honestly highly confident about the residual bug existing on live code and not being the empty path they fixed.** We **cannot** yet be highly confident it is a clean second payout. ADHD ★ next steps are population + economics, not more empty PoCs.


---

## 6. Population unlock (executed)

**2026-07-22 scan:** `partial-ssv-population-scan.ts` → **11** unmigrated VERSION_SSV clusters with last-event vc≥2, **11/11** confirmed `getClusterAssetType == SSV`.

This **locks live realism** for PARTIAL preconditions (multi-val SSV still exists). Explicit high EB still requires oracle path (attacker-settable while SSV).
