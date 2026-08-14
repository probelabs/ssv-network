# Unassailable submission set — triage-proof framing

**Goal:** Cases that cannot be dismissed as “mock-only,” “not live,” “intentional,” or “already fixed” without ignoring on-chain / production-path evidence.

---

## Ranked ship order (strongest first)

| Rank | ID | Why hard to argue | Main remaining risk |
|------|-----|-------------------|---------------------|
| **1** | **SEC-SSV-05** (empty + PARTIAL) | Production E2E cash-out; PARTIAL also proven on **live mainnet module bytecode** | Empty path hotfixed live (disclose honestly; PARTIAL still live) |
| **2** | **SEC-SSV-03** | Pure ETH path; full-network production E2E; still live post-hotfix | Immunefi **SSV-4** known-list (if listed → do not submit) |
| **3** | **SEC-SSV-01** | Source-true increase-limit gap on execute | Live open windows **= 0**; primary PoCs use harness storage inject |

**Do not ship:** SEC-SSV-02 (#630 public accepted), SEC-SSV-04 Low.

---

## Preemptive rebuttals (paste mentally into every form)

### SEC-SSV-05 — High (theft of unclaimed yield)

| Triage says… | Response |
|--------------|----------|
| “Harness only / mock EB” | **PRODUCTION E2E empty:** pre-v2 → upgrade → real `commitRoot` → `updateClusterBalance` → empty + `migrate{0}` → victim on **different operators** → production `withdrawAllOperatorEarnings`. **PRODUCTION E2E PARTIAL** same ladder with remove-one. |
| “Already fixed on mainnet” | Empty path: **yes**, module hotfix 2026-05-06. **PARTIAL path still open on live bytecode** (etched PoC 3/3; production PARTIAL E2E). Submit as: vulnerable design in v2.0.0 + **ongoing live residual**. |
| “Need third-party evil operators” | **No.** Attacker registers **private** operators + own cluster (documented solo path). Victim funds **distinct** ops. |
| “Not principal theft → Low” | Cash-out is **operator earnings from shared proxy ETH** that backs deposits → Immunefi **theft of unclaimed yield** (High). Temporary freeze when float empty. Not Critical free mint — we already say that. |
| “Oracle can clear units” | Optional cleanup if leaf exists; **not** required for exploit; attacker will not self-liq; third-party cannot liquidate `vc==0`. |

**Proof commands:**

```bash
# Core High suite (empty + PARTIAL production E2Es)
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
# expect 8 passing

# Live hotfix bytecode (empty fixed + PARTIAL still open)
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts
# expect 3 passing
```

---

### SEC-SSV-03 — Medium (griefing / theft of service)

| Triage says… | Response |
|--------------|----------|
| “Intentional empty cleanup” | Cleanup is fine; **bug is re-register not restoring / not charging max(last, implicit)**. Dual impact: fees **and** softer liquidation. |
| “SSV-4 known” | **If** Immunefi lists SSV-4 → withdraw. If not listed → code still does it; PoC proves impact. **Check before submit.** |
| “Oracle lag zero / minBlocks=0” | Lag is **time until leaf is applied**, not the param alone. Attacker delays calling `updateClusterBalance`; undercharge is real for any positive block window (PoC uses 40 blocks). |
| “Only harness” | **PRODUCTION E2E:** full `SSVNetwork` + real oracle quorum + production `updateClusterBalance` → empty → re-reg → undercharge vs preserved path. |

```bash
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
# expect 6 passing
```

---

### SEC-SSV-01 — Medium (secondary)

| Triage says… | Response |
|--------------|----------|
| “Mock injection ≠ real bug” | Models **in-flight / residual** `OperatorFeeChangeRequest` storage; `execute` still skips `FeeExceedsIncreaseLimit`. On-chain history: pending requests existed (op 695 class). |
| “No live window now” | **Agree.** Full scan open_now=0. Submit as **code defect + historical residual**, not “draining mainnet today.” Demote live urgency; do **not** demote mechanism. |
| “Absolute caps prevent harm” | Caps bound mint; **within** band, min→max is still ~43k× burn grief / liquidation cascade. |

```bash
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts
# expect 4 passing
# Mainnet: docs/audit/sec-ssv-01-mainnet-forensics.md (open_now=0)
```

---

## What “not possible to argue” means in practice

1. **Kill step uses production functions** (register / remove / migrate / updateClusterBalance / withdraw / execute).  
2. **Cash-out or economic measurement** is on-proxy ETH or cluster balance, not only storage ghosts.  
3. **Unprivileged attacker** (cluster owner or operator owner — not DAO).  
4. **Live residual stated accurately** (don’t claim empty-05 live High after hotfix).  
5. **Known-list checked** (SSV-4, public #630).  
6. **One-command PoC** with expected pass count.

---

## Recommended Immunefi order

1. **SEC-SSV-05** first — dual E2E + live PARTIAL appendix. Severity **High**.  
2. **SEC-SSV-03** — only if SSV-4 **not** on known list. Severity **Medium**.  
3. **SEC-SSV-01** — optional third; lead with mainnet honesty (window closed). Severity **Medium** code residual.

---

## Absolute do-nots (arguments you would lose)

- Claim empty sticky High is **live** without PARTIAL.  
- Claim SEC-SSV-02 as novel (#630).  
- Claim Critical principal wipe without new PoC.  
- Hide mocks on non-E2E tests — label them as mechanism steps.  
- Invent SEC-SSV-06 for PARTIAL (same root as 05).
