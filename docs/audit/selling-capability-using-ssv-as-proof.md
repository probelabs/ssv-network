# Selling capability to the market using SSV as proof

**Context:** Post-engagement strategy note after the SSV Network v2 / proof audit work.  
**Related:** frozen `main` vs live modules, SEC-SSV residuals, PARTIAL team triage, multi-audit reality.

---

## The core idea

> **Selling the capability to the market using SSV as proof is often more valuable than another SSV SOW.**

| Term | Meaning |
|------|---------|
| **SOW to SSV** | They pay you once (or again) to work *on their stack*. |
| **Capability to the market** | *Other* buyers pay you because SSV proved you can do a hard, realistic job. |

**SSV is a reference, not the customer forever.**

---

## Why another SSV SOW is a weak growth engine

1. **Small, saturated buyer**  
   One protocol, already multi-audited, `main` frozen, triage is sophisticated. Budget for “another full pass” is limited.

2. **Low repeat frequency**  
   After v2 + hotfix + bounty, they don’t need a big audit every quarter. Maybe a small live-check.

3. **You’re competing with incumbents**  
   Established audit firms, existing relationships, internal security. Hard to win a large re-audit as the new logo.

4. **Findings inventory is partly burned**  
   Known issues and impact-refuted PARTIAL don’t convert to “we need you urgently.”

So a second SSV engagement can be **fine income**, but it’s a **side quest**, not a **business model**.

---

## What “capability using SSV as proof” means

You productize what you *did* and *learned* on SSV into something **any similar protocol** can buy:

| You built on SSV | What you sell next |
|------------------|--------------------|
| Dual ledgers, migration, cToken-like rewards | “Post-upgrade modular staking / fee-share audit” |
| Live modules ≠ git main | “Mainnet pin verification (codehash ↔ source ↔ SAFE)” |
| Deviation-only economics + honest severity | “Economic conservation review (not inflated Highs)” |
| Residual/reopen discipline, Immunefi packaging | “Bounty-grade residual map + partner DD pack” |
| Empty fix live vs PARTIAL incomplete | “Hotfix completeness vs public pin” |

**Proof** = “We already did this on a large live DVT/staking network (SSV). Here’s the method and outcomes (without oversharing confidential bounty detail).”

**Customer** = next protocol in the same *class*, not necessarily SSV.

---

## Concrete pitch example

**Weak pitch to Protocol B:**  
“We audited SSV; hire us to re-audit SSV-style code generically.”

**Strong pitch to Protocol B:**  
“After major releases, most firms audit a git tag once. On SSV-class systems we learned:

1. Production often runs **hotfixed modules** not on `main`  
2. **Migration + dual books** create residual paths audits miss  
3. **Fee/share tokens** need conservation checks or PoCs overclaim theft  

We deliver a **2–3 week post-mainnet assurance** package: live pin, migration health, fee conservation, residual register. SSV is our reference engagement for this methodology.”

Protocol B doesn’t care that SSV said “no” on PARTIAL. They care that you **know the failure modes** and **won’t waste their time**.

---

## Why the market often pays more than SSV would

| Factor | Another SSV SOW | Market (many protocols) |
|--------|------------------|-------------------------|
| Number of buyers | 1 | Dozens of staking / restaking / DVT / modular fee systems |
| Pain | Already audited | Often *about* to upgrade or just upgraded |
| Differentiation | “5th auditor” | “We specialize in post-ship, live pin, dual ledger” |
| Pricing power | Low | Higher if you’re the specialist |
| Sales motion | Hard inbound to Labs | Outbound + content + “SSV-hardened methodology” |

One SSV engagement → **N copies** of a productized service.  
N SSV re-audits → still **one** relationship and diminishing returns.

---

## What you sell without selling SSV’s secrets

You sell **capability**, not their private bug list:

- **Public-safe case study:** dual-book migration, live ≠ main, severity honesty (empty fixed / PARTIAL impact model)
- **Playbooks:** residual YAML, `reopen_if`, live etch tests, population scans
- **Named offering:** e.g. *Post-Mainnet Modular Staking Assurance*
- **Proof of judgment:** accepting a sophisticated “no theft” argument when the code path was real—rare and sellable to serious teams

You do **not** need SSV’s permission to say: “We work on large Ethereum staking/DVT contract systems and post-upgrade residual analysis.”  
You **do** need care on disclosure for private bounty details.

---

## Mental model

```
SSV engagement
    │
    ├─► Cash from SSV (nice if it happens)
    │
    └─► Assets you keep forever
            • Method (live pin, dual ledger, conservation)
            • Artifacts (templates, residual discipline)
            • Credibility (hard production system)
            • War stories (hotfix vs main, triage quality)
                    │
                    ▼
            Sell the same package to Protocol B, C, D…
```

| | |
|--|--|
| **SSV SOW** | Rent for time on their codebase |
| **Capability** | Equity in a **repeatable product** whose first production trial was SSV |

---

## Related offers (SSV-shaped market)

| Priority | Offer | Why it fits “capability” |
|----------|--------|---------------------------|
| 1 | Live pin report (main vs hotfix modules vs verified source) | Differentiator few full audits do well |
| 2 | Based Applications / adjacent product audits | Moving Solidity; use SSV method as proof |
| 3 | Staking app + migration UX security | Matches post-v2 go-to-market |
| 4 | Retainer: quarterly drift + residual reopen checks | Fits frozen-main ops mode |
| 5 | Node/DKG review (or partner for it) | Org velocity is off-contract; optional expansion |

### What not to lead with

- Another full re-audit of the same v2 modules for SSV  
- Refiling known / impact-refuted issues as open Highs  
- “cSSV isn’t open source / isn’t in the repo” (it is—hurts credibility)

---

## Bottom line

- **Another SSV SOW:** possible, small, competitive, one-off.  
- **SSV as proof:** turns one deep engagement into a **category story** (“post-mainnet staking/DVT assurance”) you can sell many times, often to teams that *haven’t* had five audits yet and are about to ship their own “v2.”

That’s why it’s often more valuable: **leverage**. One hard reference compounds; one more invoice from a fully audited, quiet `main` does not.

---

## Cross-links in this workspace

- **Contacts + grant-funded public report:** `docs/audit/ssv-gtm-contacts-and-grants.md`
- Thread model (PARTIAL triage): `docs/audit/sec-ssv-05-partial-thread-model.md`
- Known issues: `proof/known-issues/SEC-SSV-0*.yaml`
- Residuals: `proof/residuals/`
- Project memory pointer: `CLAUDE.md` (SEC-SSV-05 PARTIAL section)
