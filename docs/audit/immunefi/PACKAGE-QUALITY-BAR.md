# Immunefi package quality bar (from SEC-SSV-05 High)

**Reference package:** SEC-SSV-05 (High) — already submitted.  
**Secret PoC gist:** https://gist.github.com/buger/2f845a13aea65a64c1dc35ba3e5d2bc3  

Use this recipe for **every** ship-set submission (Med included). Do not ship a thinner package for Medium.

---

## What the High package contains

| Layer | Artifact | Role |
|-------|----------|------|
| **1. Full report** | `SEC-SSV-0N-immunefi-report.md` | Title, ≤5-sentence summary, root-cause chain, attacker model A/B, severity calibration, impact mapping, fix, PoC commands, references |
| **2. Form description** | `SEC-SSV-0N-immunefi-form-description.md` | Paste into Immunefi “description” — brief, background, code quotes, attacker steps, contrast, persistence, PoC pointer |
| **3. Form PoC field** | `SEC-SSV-0N-immunefi-form-poc.md` | Secret gist URL, clone/copy/run, expected N tests table, honesty notes |
| **4. Secret gist only** | `poc-gists/sec-ssv-0N/` | **README + single `.test.ts` only** — no KI YAML, no full report |
| **5. KI + residual** | `proof/known-issues/` | Severity, reproducer, notes, disposition |
| **6. Optional deep docs** | attacker-models / economic-bounds / mainnet precheck | Only when needed for High or live residual |

---

## How the High PoC is structured (the E2E ladder)

SEC-SSV-05 tests climb from mechanism → scale → cash-out → production:

| # | Layer | What it proves |
|---|--------|----------------|
| 1–2 | **Mechanism** | Sticky state / zero-value migrate accepted |
| 3 | **Accounting** | Full deviation inject into DAO + operators |
| 4 | **Worst case** | MAX_EB scale |
| 5 | **Confidence / shared pool** | Victim ETH leaves proxy to attacker (harness withdraw = same `CoreLib.transferBalance`) |
| 6 | **PRODUCTION E2E** | Pre-v2 → upgrade → **real oracle root** → empty+migrate{0} → victim on **different operators** → production `withdrawAllOperatorEarnings` |

**Rules that made triage trust it:**

1. **One command** after copy: `npx hardhat test test/integration/audit/<file>.ts`  
2. **Exact path** in-tree documented in gist README  
3. **No custom harness contracts** — only upstream fixtures/helpers  
4. **At least one production E2E** without mock-only state for the kill step  
5. **Quantitative** worst case (numbers, ratios)  
6. **Honest severity** (High not Critical by default; live residual called out)  
7. **Contrast** with sibling findings (05 vs 03 opposite EB empty behavior)  
8. **Attacker is unprivileged** and product-realistic (private operators / cluster owner)

---

## High issue (SEC-SSV-05) — short readme for humans

**Bug:** On VERSION_SSV, empty remove leaves sticky `clusterEB.vUnits`. `migrateClusterToETH` with `vc==0` and `msg.value=0` injects full sticky units as operator/DAO **deviation**. Operators accrue and withdraw from the **shared** proxy ETH (other users’ deposits).

**PoC cash-out:** production `withdrawAllOperatorEarnings` after phantom accrual; victim funded a **different** operator set so drain is not “same-cluster fee recycling.”

**Live note (post-submit diligence):** Mainnet hotfix (2026-05-06) fixed **empty** sticky path; **PARTIAL** remove-one residual still open on live bytecode — same root family, not a new High id. Original submission targets **v2.0.0 / pre-hotfix** code path (and historical exposure).

---

## Medium packages must match this bar

| ID | Severity | Gist | Production E2E standard |
|----|----------|------|-------------------------|
| SEC-SSV-05 | High | `buger/2f845a13…` | Yes (legacy upgrade + real root + production withdraw) |
| SEC-SSV-01 | Medium | `buger/871baf4c…` | Harness execute path + mainnet precheck honesty |
| SEC-SSV-03 | Medium | `buger/67fc128c…` | **Full network + real oracle root + empty/re-reg undercharge** (added to match High bar) |

---

## Gist update checklist (when refreshing a secret gist)

```bash
# Stage from repo (example SEC-SSV-03)
cp test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
   docs/audit/immunefi/poc-gists/sec-ssv-03/
# Edit README expected test count
# Manually update secret gist contents (do not make public)
```

Never put report/KI YAML in the public-facing gist.
