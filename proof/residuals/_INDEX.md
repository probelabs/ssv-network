# Residual refuse map (`proof/residuals/`)

**Purpose:** Machine-readable freeze of every `R-*.yaml` residual for SSV Network v2.0.0. Reopen requires a **new root assumption** (see each YAML `reopen_if`), not restatements of SEC-SSV-01…05 or Specter soft residuals.  
**Date:** 2026-07-22  
**Working branch pin:** `ssv-staking` / v2.0.0 “SSV Staking”  
**Ship set (known issues, locked disposition):** SEC-SSV-01 · SEC-SSV-02 · SEC-SSV-03 · SEC-SSV-04 · SEC-SSV-05 — see [`../known-issues/`](../known-issues/)

**Policy:** Prefer this index over mutating residual YAML when tooling is stable. All residuals below are `status: closed`.  
**Note:** Reopen requires a **new root assumption** matching an active `reopen_if` entry in the source YAML — refuse-code alone is not a reopen gate.

Ported from Tare Sherlock residual discipline (`EXHAUSTED_NULL` / `OOS_TRUST` / …) and adapted to SSV Specter + Proof.

---

## Changelog — PARTIAL team triage (2026-08-14)

**`R-sec-ssv-05-partial-live-open`:** Project/Immunefi reply to leonidbugaev **accepted mechanism**
(incomplete #614 sticky after partial SSV remove + migrate deviation overstate) and **rejected impact**
as self-funded deviation-only conservation (cluster debit = operator/network accrual basis **S**;
migrate funds to **S**; no third-party extraction). Canonical thread model:
[`docs/audit/sec-ssv-05-partial-thread-model.md`](../../docs/audit/sec-ssv-05-partial-thread-model.md).
Do not refile PARTIAL as shared-pool theft without a new conservation-breaking `reopen_if`.

---

## Refuse-code enum (SSV-adapted)

Closed enum for primary refuse reasons:

| Code | Meaning |
|------|---------|
| `EXHAUSTED_NULL` | Surface forced (Specter / campaign / twin); 0 novel untrusted High/Medium beyond documented KIs |
| `OOS_TRUST` | Requires trusted-role malice/skip (DAO owner, majority oracle, Lazy ops-only path) |
| `KNOWN_ISSUE` | Documented SEC-SSV-* residual; ship_with_known_issue |
| `APPROVAL_CLASS` | Operator-owner voluntary fee / whitelist footguns that are “user error,” not clean untrusted theft |
| `LOW_SELF_HELP` | Low severity, self-help, or ops/doc false-safety without principal theft |
| `INTEGRATOR_VIEW` | Spec/doc/off-chain consumer integrity only; no on-chain fund path |
| `NO_UNTRUSTED_ROOT` | No untrusted path to fund loss; closed for Immunefi High/Medium filings |
| `DUPLICATE_SHIP` | Already covered by ship KIs or known duplicate writeup |
| `ORACLE_TRUST` | Requires malicious oracle quorum / semi-trusted oracle coalition beyond program trust model |
| `UPGRADE_HORIZON` | Migration / UPGRADE_TIMESTAMP window residual; live impact conditional on pending state |

---

## Residual index

| id | refuse_code | note |
|----|-------------|------|
| `R-sec-ssv-01-upgrade-fee` | `KNOWN_ISSUE` / `UPGRADE_HORIZON` | Pre-upgrade fee request can execute as ETH fee. Secondary: upgrade-window only. Do not refile as Critical unbounded mint. |
| `R-sec-ssv-02-empty-cssv` | `KNOWN_ISSUE` | Empty cSSV supply orphans network fee delta from accEthPerShare. Yield orphan, not principal theft. |
| `R-sec-ssv-03-eb-reset` | `KNOWN_ISSUE` | ETH empty→re-register undercharge. Mechanism real; **Immunefi do_not_submit** — Known Issues accept baseline-until-next-root. |
| `R-sec-ssv-04-stale-liq` | `KNOWN_ISSUE` | `liquidate()` does not require latest EB root; delayed forced liquidation / fee lag. Twin LazyOracle models this. |
| `R-sec-ssv-05-phantom-migrate` | `KNOWN_ISSUE` | SSV sticky EB + empty migrate injects phantom ETH vUnits. Shipped High. Do not refile under new name. |
| `R-specter-domain-conservation` | `EXHAUSTED_NULL` | Domain / twin / sticky / coupling campaigns: 0 novel High beyond SEC-SSV KIs. Soft Lazy undercharge stays OOS_TRUST. |
| `R-oracle-quorum-boundary` | `EXHAUSTED_NULL` | Weighted coalitions forced at boundary; under-quorum cannot finalize; mono block holds. Novel High requires `ORACLE_TRUST`. |
| `R-precision-lattice-entrypoints` | `EXHAUSTED_NULL` | Packing residue classes on deposit/fee/stake entrypoints; MaxPrecision gates; 0 novel scale-theft High. |
| `R-hunt-round3-null` | `EXHAUSTED_NULL` | Third product hunt: 0 novel Med+; expanded 04/05 evidence |
| `R-sec-ssv-05-partial-live-open` | `KNOWN_ISSUE` | PARTIAL sticky still open on live hotfix bytecode (~2× fee overcharge). Same root as SEC-SSV-05; Medium residual. |
| `R-sec-ssv-05-live-hotfix-empty` | `KNOWN_ISSUE` | Empty sticky migrate live-patched 2026-05-06 (PR #614 modules). Demote live High for empty path. |
| `R-staking-fractional-remainder-pr636` | `EXHAUSTED_NULL` | Upstream PR #636 forced-settle remainder; distinct from SEC-SSV-02; Low dust unless amplified. |
| `R-killblind-cold-paths` | `EXHAUSTED_NULL` | Kill-blind cold paths 0 novel Med+. |

**Count:** 13 residuals · all `closed` · primary refuse tagged above.

---

## How to use (anti-dilution)

1. Subagent claims a “new Medium/High” → match against this table + source YAML `do_not_refile_as`.  
2. If primary `refuse_code` hits → **park**, do not polish a submission.  
3. Reopen **only** if a concrete `reopen_if.assumption` is falsified (new root).  
4. Never launder Track B residuals into Track A ship set (SEC-SSV-*) as novel issues under a new name.  
5. Twin policy **soft** divergence (LazyOracle skip inside freshness window) → document as `OOS_TRUST` / SEC-SSV-04 residual, not novel High. **Hard** conservation breaks are always ship-blocking.

---

## Soft vs hard residuals (Specter twin)

| Class | Fail CI? | Example |
|-------|----------|---------|
| **Hard** | Yes | ETH conservation break, cSSV supply desync, free mint, phantom vUnits on honest path |
| **Soft** | No (park) | LazyOracle stale-EB liquidate delay; LazyLiquidator lag; fee undercharge only when ops skip `commitRoot` |

---

## Source files

```text
proof/residuals/R-sec-ssv-01-upgrade-fee.yaml
proof/residuals/R-sec-ssv-02-empty-cssv.yaml
proof/residuals/R-sec-ssv-03-eb-reset.yaml
proof/residuals/R-sec-ssv-04-stale-liq.yaml
proof/residuals/R-sec-ssv-05-phantom-migrate.yaml
proof/residuals/R-sec-ssv-05-live-hotfix-empty.yaml
proof/residuals/R-sec-ssv-05-partial-live-open.yaml
proof/residuals/R-specter-domain-conservation.yaml
proof/residuals/R-oracle-quorum-boundary.yaml
proof/residuals/R-precision-lattice-entrypoints.yaml
proof/residuals/R-hunt-round3-null.yaml
proof/residuals/R-killblind-cold-paths.yaml
proof/residuals/R-staking-fractional-remainder-pr636.yaml
```

