# Upstream novelty triple-check — SEC-SSV-01..05

**Fetched:** 2026-07-22 (real upstream `ssvlabs/ssv-network`, not `probelabs` fork)  
**Method:** GitHub REST issue/PR listing + full bodies/comments for security threads; `git ls-remote` / shallow fetch of `main`, `deploy/hotfix`, PRs `#614/#629/#636/#581/#505`; mainnet diamond storage + `ModuleUpgraded` logs via Blockscout; keyword search API.

**Upstream pin:**
| Field | Value |
|-------|--------|
| Repo | https://github.com/ssvlabs/ssv-network |
| `main` tip (git) | `9bb7b21` (2026-04-28) — **pre-hotfix source** |
| Last `main` push (API) | 2026-07-16 (mostly Renovate / dep dashboard) |
| Open issues (non-PR) | **#638**, **#617** only (from all-state scan) |
| Hotfix branch | `deploy/hotfix` @ `f7ac487` (open PR **#614**, multi-approved, **not merged to main**) |

---

## Live mainnet modules (authoritative for “is it still exploitable?”)

Proxy `0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1` — `ssvContracts` diamond mapping:

| Module | ID | Live address | Match |
|--------|-----|--------------|--------|
| SSV_OPERATORS | 0 | `0x38Da…fA45` | v2.0.0 initial |
| **SSV_CLUSTERS** | 1 | **`0x3611…32B4`** | **Hotfix attestation** (bytecode hash = attestation) |
| SSV_DAO | 2 | `0x94ef…dd4F` | initial |
| SSV_VIEWS | 3 | `0xf739…c19F` | initial |
| SSV_OPERATORS_WHITELIST | 4 | `0xE8CE…196B` | initial |
| SSV_STAKING | 5 | `0x238C…959A` | initial |
| **SSV_VALIDATORS** | 6 | **`0x9122…7499`** | **Hotfix** |

`ModuleUpgraded` history (Blockscout `getLogs` from upgrade):

| When (UTC) | Block | What |
|------------|------:|------|
| 2026-04-20T11:11:47Z | 24920727 | Initial v2 module attach (Clusters=`0x5DD8…`, Validators=`0xCFA7…`) |
| **2026-05-06T18:21:59Z** | **25037749** | **Clusters → hotfix `0x3611…`; Validators → hotfix `0x9122…`** |

**Implication:** GitHub `main` source is **behind live**. Novelty and live risk must be scored against **live modules**, not only `main` HEAD.

---

## Upstream activity / “new comments” (real upstream)

| Thread | State | Last human activity | Content vs our KIs |
|--------|-------|---------------------|--------------------|
| **#630** empty-cSSV freeze | closed | **2026-07-01** @yurii-ssv | **Exact SEC-SSV-02.** Team: *known, accepted; cSSV supply guaranteed non-zero; use Immunefi.* |
| **#610** uint64 liq overflow | closed | 2026-07-01 @yurii-ssv | Unrelated false-positive; Solidity 0.8 checked math. |
| **#628** liquidatable rounding | closed | 2026-07-01 @yurii-ssv | Unrelated FP; packing exact. |
| **#632** “cluster lockup” | closed | 2026-07-01 @yurii-ssv | No technical detail; Immunefi redirect. |
| **#633** “$10M criticals” | closed | **2026-07-08** @yurii-ssv | No detail; Immunefi redirect. |
| **#634** empty “J” | closed | 2026-07-08 @yurii-ssv | Deleted body. |
| **#638** Immunefi #81781 status | **open** | **2026-07-16** (author only, **0 comments**) | Status ping only — **no technical description** of which bug. |
| **#617** Renovate dashboard | open | 2026-07-16 | Deps. |
| **PR #614** hotfix migration guards | **open** (approved May 8) | May 8 2026 | **Team fix for empty sticky EB / zero-validator migrate** (see below). |
| **PR #636** fractional rewards | open | **2026-07-15** | **Different** staking bug (remainder grief via forced `onCSSVTransfer` settle). Not our SEC-SSV-02. |
| **PR #629** vUnits round-trip test | open | 2026-05-31 | Invariant test; not a finding writeup. |
| **PR #581** CAT-1-13 phantom fee | merged to feature | Apr 2026 | **Different “phantom”** — removed-operator frozen ETH index on migration, not sticky EB. |
| Renovate PRs | open | **2026-07-16…07-18** | Dependency bumps only. |

**No new technical comments** after 2026-07-08 on closed security issues. Newest non-dep signal: **#638** (private report status) and **#636** (fractional settle PR).

---

## Novelty matrix (per KI)

### SEC-SSV-01 — Pre-upgrade / incomplete execute fee guard (Medium)

| Check | Result |
|-------|--------|
| Public GH **issue** with this root | **None** |
| Public GH **PR** describing incomplete `UPGRADE_TIMESTAMP` / missing `FeeExceedsIncreaseLimit` on execute | **None** (historical fee-timelock PRs are pre-v2) |
| Live code path | **Still present** — Operators module still **initial** `0x38Da…` (not hotfixed). `executeOperatorFee` still: legacy only if `beginTime <= UPGRADE_TIMESTAMP`; no increase-limit re-check. |
| Live open window (prior scan) | **0** open execute windows; code defect remains |
| Verdict | **Novel as public GH writeup.** Not team-fixed on-chain. Do not confuse with CAT-1-12 “pending fee declaration migration” fuzz (different surface). |

### SEC-SSV-02 — Empty cSSV `_syncFees` orphan (Low)

| Check | Result |
|-------|--------|
| Public GH issue | **#630** — **same title-class root** (`_syncFees` skips `accEthPerShare` when `totalSupply==0`, advances watermark) |
| Team response | **Accepted known behavior** (2026-07-01); supply “guaranteed” non-zero |
| Live code | Staking still initial module; same branch |
| PR #636 | **Not the same** — fractional remainder, not empty-supply |
| Verdict | **NOT novel.** Duplicate of public #630. Keep as KI only as residual / ship_with_known; **do not Immunefi as original.** |

### SEC-SSV-03 — ETH empty-remove zeros EB → undercharge (Medium)

| Check | Result |
|-------|--------|
| Public GH issue matching empty→reregister fee undercharge | **None found** |
| Auditor prior | Documented as **Quantstamp residual SSV-4** class in our notes |
| Live path | ETH empty still zeros `ebSnapshot.vUnits` on Validators (hotfix keeps ETH cleanup; does **not** add sticky-last-EB on re-register) |
| Verdict | **No public GH duplicate.** Treat as **Quantstamp-class residual** for program known-list check. Public novelty: **likely yes vs GH**; Immunefi novelty: **check SSV-4 known list before claim.** |

### SEC-SSV-04 — `liquidate()` ignores latest EB root (Low)

| Check | Result |
|-------|--------|
| Public GH issue | **None** matching liquidate-vs-`MustUseLatestRoot` lag |
| Related | PR #597 tests stale-root **reject** on update path; does not force liquidate to use latest root |
| Class | Quantstamp **SSV-18**-adjacent residual in our notes |
| Verdict | **Not public GH duplicate.** Low residual; not ship Med+. |

### SEC-SSV-05 — SSV sticky EB + empty migrate phantom vUnits (High)

| Check | Result |
|-------|--------|
| Public GH **issue** with sticky empty→phantom writeup | **None** (search: sticky=0 issues; vUnits issues=0; phantom hits are #610 / CAT-1-13 different) |
| Team **knowledge** | **Yes — PR #614** + live module upgrade. Tests explicitly: *“stale vUnits on empty SSV cluster”*, *“guard zeroes before deviation loop”*, *“legacy zero-validator EB migration”*, phantom 640_000 vUnits. |
| Hotfix code | (1) `SSVValidators` VERSION_SSV: on empty, `clusterEB.vUnits = 0`. (2) `migrateClusterToETH`: if `validatorCount==0 && vUnits>0` zero before deviation inject. |
| Live | **Empty sticky path FIXED on mainnet since 2026-05-06.** Live Clusters bytecode hash matches hotfix attestation. |
| Workspace / GH `main` source | Still **pre-hotfix** (vulnerable) — lab PoCs vs `main` still red; **live is green for empty path**. |
| CAT-1-13 “phantom fee” | **Different bug** (removed operator frozen index). |
| **PARTIAL residual** | Hotfix does **not** scale sticky vUnits on **partial** SSV remove (only clears when `vc==0`). Migrate with `vc>0` still injects `vUnits - baseline`. Our PARTIAL PoC class **may still apply on live** for partial-remove→migrate. Not a separate public issue; same root family as #614’s empty guard. |
| Verdict | **Empty path: team-known + live-patched → not novel live High.** Public GH issue still absent, but Immunefi “known/fixed” risk is high. **PARTIAL overstate: not clearly fixed; residual Medium/High only with fresh PoC on hotfix bytecode — not a new root name.** |

---

## Confidence summary (ship / disclose)

| ID | Sev | GH public novel? | Team-known? | Live exploitable (2026-07-22)? | Disclose stance |
|----|-----|------------------|-------------|-------------------------------|-----------------|
| **01** | Med | **Yes** | No public fix | **Code yes; open window no** | Strongest remaining public Med if program accepts residual grief |
| **02** | Low | **No** (#630) | Yes, accepted | Theoretical only | **Do not claim novel** |
| **03** | Med | Yes vs GH | Quantstamp SSV-4 class | Yes (oracle lag) | Check known-list |
| **04** | Low | Yes vs GH | SSV-18 class | Soft lag | Residual only |
| **05 empty** | High (lab) | No public issue | **Yes (#614 + live)** | **No (patched 2026-05-06)** | **Demote live High**; historical/code on `main` only |
| **05 PARTIAL** | (same family) | No dedicated issue | Partial (empty only fixed) | **Possibly** | Residual of 05; prove on hotfix module before re-ship |

---

## One more hunt result (this pass)

### H1 — Live empty SEC-SSV-05 kill-check

- **Result:** Empty sticky migrate **dead on mainnet** (hotfix modules live).  
- **Refuse:** `KNOWN_ISSUE` / live-patched — do not invent new High for empty path.  
- **Artifact:** diamond storage + `ModuleUpgraded` @ block 25037749 + PR #614 tests.

### H2 — PARTIAL sticky still open after hotfix?

- **Hypothesis:** SSV remove-one keeps full `clusterEB.vUnits`; migrate injects overstated deviation.  
- **Hotfix code supports hypothesis** (empty-only clear).  
- **Not promoted to new KI id** (same root family as SEC-SSV-05; already PARTIAL in suite).  
- **Next if reopened:** PoC against live Clusters bytecode / forked hotfix, not workspace pre-hotfix `main`.

### H3 — External signal PR #636 (fractional settle)

- Open PR on real upstream (2026-07-15): forced settlement remainder loss via `onCSSVTransfer`.  
- **Not in our SEC-SSV-01..05 set.** Severity typically Low dust unless amplified.  
- Record as residual candidate `R-staking-fractional-remainder` if we expand ship set later — **do not merge into SEC-SSV-02**.

---

## What “real upstream” means here

| Clone | Role |
|-------|------|
| `ssvlabs/ssv-network` | **Authoritative** for issues/PRs/comments/modules |
| `probelabs/ssv-network` (this workspace `origin`) | Audit fork / engagement tree — **not** the public issue tracker |

---

## Machine-readable snapshot

See also: `docs/audit/freeze/top10-evidence/upstream-github-novelty-scan.json` (earlier keyword dump).  
This document supersedes the keyword-only scan with **thread bodies, team comments, hotfix code, and live module proof**.
