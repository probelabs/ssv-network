# SSV go-to-market: contacts & grant-funded public reports

**Purpose:** Practical contacts and framing for selling assurance work related to SSV (or using SSV as a reference).  
**Related strategy:** [`selling-capability-using-ssv-as-proof.md`](./selling-capability-using-ssv-as-proof.md)  
**Recorded:** 2026-08-14  

---

## 1. Public contacts (for outreach)

Prefer the path that matches the offer. These are **published** business contacts—not scraped personal inboxes.

### Best fits for a sales / grant pitch

| Who | Contact | Use for |
|-----|---------|---------|
| **SSV Labs (core dev)** | **office@ssvlabs.io** | Commercial security / assurance engagement with the eng org |
| | Legal entities on [ssvlabs contact page](https://www.ssvlabs.io/contact-us): **Coin-Dash Ltd.** (30 HaArba’a St., Tel Aviv, Israel 6473926), **Rhombus Technologies Inc.** (3 Gateway Center, 12th Floor, Office 1224, Newark, NJ 07102, USA) — same email | Formal SOW / invoices later |
| **Grants / ecosystem funding** | **matthias@ssv.network** ([get-funded](https://ssv.network/get-funded)) | **Grant-funded public report** / public-goods tooling (see §2) |
| | Apply: [Grants Program Notion](https://ssvnetwork.notion.site/Grants-Program-100708191b0048698bd734fb98642db7) | Formal grant application |
| **General network** | **hello@ssv.network** (ToS / site notices) | Generic inbound; may get routed |
| | **info@ssv.network** (privacy / some listings) | Alternate general inbox |
| **Foundation** | [ssv.foundation](https://www.ssv.foundation/) — site points at **hello@ssv.network** | DAO/Foundation-facing assurance |

### Security / disclosure (not for “sell an audit”)

| Channel | Link / note |
|---------|-------------|
| **Immunefi (bugs only)** | [ssvnetwork bounty](https://immunefi.com/bug-bounty/ssvnetwork/information/) — vulns only, **not** commercial sales |
| **GitHub** | [ssvlabs/ssv-network](https://github.com/ssvlabs/ssv-network) — Discord `#dev-support` for protocol Qs, not sales |

### Community / warm intros

| Channel | Link |
|---------|------|
| **Discord** | [discord.gg/5vT22pRBrf](https://discord.gg/5vT22pRBrf) — better after a short email, not cold spam |
| **Governance forum** | [forum.ssv.network](https://forum.ssv.network/) — DIPs/grants visibility, not cold pitch threads |
| **X** | [@ssv_network](https://x.com/ssv_network) |
| **LinkedIn** | [SSV Labs company](https://www.linkedin.com/company/ssv-labs) |
| **Snapshot** | [mainnet.ssvnetwork.eth](https://snapshot.org/#/mainnet.ssvnetwork.eth/) |

### Who to write for *what*

| Offer | First contact |
|-------|----------------|
| Paid **live pin / residual assurance** for Labs | **office@ssvlabs.io** |
| **Grant-funded** public report / tooling | **matthias@ssv.network** + grant form |
| Already in an Immunefi thread | Stay in that channel; don’t dual-pitch closed findings as a sale |
| Based apps / other products | Still Labs **office@**, or repo maintainers after intro |

### Pitch hygiene

1. Subject e.g.: *Post-mainnet modular staking assurance (live pin ≠ git) — short intro*  
2. Lead with **capability + method**, not “we found Highs you missed.”  
3. One page PDF / link to **public-safe** case study only.  
4. Don’t use Immunefi as a sales funnel for closed issues.

**Primary commercial email:** `office@ssvlabs.io`  
**Primary grants email:** `matthias@ssv.network`

---

## 2. What “grant-funded public report” means

**Not:** “Pay us privately to re-audit your contracts and keep it confidential.”

**Yes:** “Fund us (via the **DAO / Foundation grants program**) to produce **public-goods security work** that helps the SSV ecosystem — and the report (or a large part of it) is **published openly**.”

You get paid from **grant money**, not (only) from a commercial SOW with Labs eng. The deliverable is something the **community can use**, not only a private client PDF.

### Why that path exists at SSV

On [ssv.network/get-funded](https://ssv.network/get-funded) they run a **community grants program** for teams building **apps, services, and tooling** on SSV. Contact: **matthias@ssv.network**.

That budget is for **ecosystem public goods**, not for “hire another Quantstamp for Labs’ private comfort.”

Pitch to **matthias** / the grant form should sound like:

> We will produce **open** assurance material (method, live-pin checklist, residual map, maybe tooling) that **operators, integrators, and the DAO** can use — not a secret sales audit.

### Example grant-shaped deliverables

| Deliverable | Why it fits “grant” |
|-------------|---------------------|
| **Public post-mainnet assurance write-up** | Dual books, live modules vs git, migration health, closed vectors — **education** for the network |
| **Open checklist / runbook** | “How to verify module codehash ↔ source after upgrade” |
| **Open residual register** | What was tested, fixed / by design / residual (no exploit dumps) |
| **Small tooling** | Script to compare live codehash to known release; population scan docs |
| **Integrator DD pack** | Short public PDF partners can attach to due diligence |

Payment from **grant**; output **public** (repo, forum, docs, GitHub).

### Commercial SOW vs grant

| | **Commercial SOW** (`office@ssvlabs.io`) | **Grant-funded public report** (`matthias@` + form) |
|--|------------------------------------------|-----------------------------------------------------|
| **Who pays** | Labs / company | Foundation / DAO grants |
| **Who owns the work** | Client; often confidential | Ecosystem; expected to be **open** |
| **Pitch** | “Buy our assurance service” | “Fund public-goods security research/tooling” |
| **Findings** | Private unless they allow publish | Written for **public** from day one |
| **Success** | Invoice + private report | Grant approved + published artifact |

### Why this fits *our* situation

After a multi-audit, frozen-`main` protocol:

- They may **not** buy another private full audit.
- They **might** fund a **narrow, open** package: live pin methodology, migration hygiene, residual honesty — if it looks like **network public good**, not “more audit logos.”

That also supports **selling capability to the market**: the **public report itself** is your **case study** for Protocol B.

### What a grant is *not*

- Free work for exposure only (you still ask for **grant $**)  
- Dumping private Immunefi PoCs on the forum  
- Pretending a commercial re-audit is a “grant” (reviewers will reject that)

### One-line definition

**Grant-funded public report** = the DAO/Foundation **pays you** to produce **security research or tooling that is published for everyone**, not a private engagement only for Labs.

### How much to ask / how much they can give

Public figures and forum history (verify with **matthias@ssv.network** before locking a number—tiers change).

#### What they *can* give (program scale)

| Source | Figure |
|--------|--------|
| **Marketing / site** | **“$5M Grants Program”** — total pool marketing, **not** a per-grant automatic max ([get-funded](https://ssv.network/get-funded)) |
| **Historical scale (2024 strategy post)** | **60+ grants**, **>$3M** total disbursed under the program |
| **Micro-grants** | Explicitly **&lt; $15K** — often **retroactive** for useful contributions ([New SSV Grant Strategy](https://forum.ssv.network/t/announcement-new-ssv-grant-strategy/1441), Jun 2024) |
| **Older DIP-5-style committee budget** | Millions in USDC/SSV for the **committee** overall, not one applicant |

**Typical open/ecosystem grants (forum examples):**

| Example | Rough size |
|---------|------------|
| Education / small community | ~**$7.5K** |
| Micro tooling / small build | **&lt; $15K** |
| Staking pool / product build | **$60K–$70K** (milestones; often **70% SSV / 30% USDC** historically) |
| Larger integration / expansion | Higher, often **strategic / RFP / big partners** |

**2024 strategy shift:** less seed MVP + TVL milestones; more **open grants** for unique/critical ecosystem components (monitoring, tooling, clients, operator tooling, major integrations). A **security assurance + open tooling** pitch can fit **developer tools / monitoring / community programs** if framed as public goods.

#### Not the same budget (don’t anchor your ask here)

| Bucket | Size | Notes |
|--------|------|--------|
| **Labs / DVT roadmap DIPs** | Multi‑**millions** (e.g. DIP-31 / DIP-53-class **$15M**-scale Labs funding) | Core team delivery, not outsider security grants |
| **Immunefi** | Up to **$250K** Critical (program rules) | **Bugs**, not “fund our report” |
| **Compose-style research line items** | e.g. **$100K** research slice in a Labs DIP | Exceptional, not standard for cold applicants |

#### Recommended ask for *our* public security package

Be realistic: not a full product build; time-boxed **public-goods assurance**.

| Package | Scope (rough) | **Ask range** | Fit |
|---------|----------------|---------------|-----|
| **Micro / retro** | Short public residual note + checklist; work already partly done | **$5K–$15K** | Matches **micro-grant** band; easiest “yes” |
| **Standard open grant** | Public report + live pin method + open residual register + optional small scripts | **$20K–$40K** | Credible for **4–8 weeks** senior time |
| **Stretch** | Above + quarterly updates (6–12 mo) or more tooling | **$40K–$75K** | Only with clear milestones + strong open deliverables |
| **Don’t lead with** | “Full protocol re-audit like Quantstamp” | **$150K–$500K+** | Wrong lane vs existing audits |

**Practical recommendation:**

1. **Target: $25K–$35K** — single milestone-heavy open grant (public methodology + live pin/runbook + residual register + optional scripts).  
2. **Floor / fallback: $12K–$15K** — micro if they only want a short public write-up.  
3. **Ceiling for first proposal: ~$50K** unless the committee invites a larger strategic scope.

Budget in **USD-equivalent**; accept historical **SSV + stablecoin** mixes (e.g. 70/30 SSV/USDC showed up in several proposals).

#### How to justify the number (labor, not brand tax)

| Work | Days (illustrative) | At ~$1.5–2.5k/day senior |
|------|---------------------|---------------------------|
| Live pin + module codehash pack | 5–8 | |
| Public residual / closed-vector report | 5–10 | |
| Checklists + open docs polish | 3–5 | |
| Optional tooling | 5–10 | |
| **Total** | **~3–6 weeks** | **~$20K–$50K** |

Same order of magnitude as mid-size **product** grants ($60K), **below** them because this is not shipping a full product—honest and fundable.

#### Bottom line (grants)

| Question | Answer |
|----------|--------|
| **How much can they give?** | Program marketed at **$5M** total; individual grants commonly **micro &lt;$15K** up to **tens of thousands**; bigger strategic deals exist but aren’t the default. |
| **How much should we ask?** | **$25K–$35K** target; **$15K** micro fallback; avoid six-figure “re-audit” asks for a public report. |
| **Reality check** | Confirm current tiers with **matthias@ssv.network** before submitting. |

---

## 3. Strategy recap (pointer)

Full write-up: **[`selling-capability-using-ssv-as-proof.md`](./selling-capability-using-ssv-as-proof.md)**

Core idea: another SSV SOW is a weak growth engine; **SSV as proof of a repeatable post-mainnet assurance product** is often more valuable than a second SSV invoice.

---

## 4. Public-report hygiene (if publishing)

See also discussion in session notes: a **methodology / residual** public report is fine; dumping the full private engagement is not.

| Public-safe | Keep private / redact |
|-------------|------------------------|
| Scope, method, closed vectors | Full Immunefi forms + secret gists |
| Live ≠ main at high level | Step-by-step PoCs on unfixed trees |
| Residual status (fixed / by design / residual) | Overclaimed severity drafts |
| Public-safe case study | Internal ADHD / sell-strategy dumps |

---

## 5. Cross-links

| Doc | Path |
|-----|------|
| Selling capability (SSV as proof) | `docs/audit/selling-capability-using-ssv-as-proof.md` |
| PARTIAL thread model / team triage | `docs/audit/sec-ssv-05-partial-thread-model.md` |
| Known issues | `proof/known-issues/` |
| Residuals | `proof/residuals/` |
| Project memory | `CLAUDE.md` (SEC-SSV-05 PARTIAL section) |
