# Submit-set decision (SSV residuals) — freeze

**Date:** 2026-07-22  
**Filter:** untrusted or clearly scoped residual · not refile without new path · Medium+ only when e2e PoC · **no invent Highs**

---

## Track A — Immunefi / ship set (do not dilute)

| ID | Decision | Severity | PoC | Submit? |
|----|----------|----------|-----|---------|
| **SEC-SSV-05 empty** | prior knowledge #614 | High (mechanism) | empty sticky E2E | **No** — closed by team as internal/pre-existing fix |
| **SEC-SSV-05 PARTIAL** | ship_with_known_issue | **Medium** | partial + live-bytecode suites; gist `46a55d88…` | **Yes — reported** |
| **SEC-SSV-01** | ship_with_known_issue | Medium | upgrade fee guard | Optional (live open window = 0) |
| **SEC-SSV-03** | **do_not_submit** | Medium (mechanism) | empty EB reset E2E (lab) | **No** — Immunefi Known Issues accept baseline-until-next-root |

## Track B — Documented residual (do not pad ship set)

| ID | Severity | Why not submit as Med+ pad |
|----|----------|----------------------------|
| **SEC-SSV-03** | Medium mechanism | Immunefi Known Issues: new validators @ 32 ETH baseline until next root “accepted by design” |
| **SEC-SSV-02** | Low | Yield orphan only; empty cSSV (#630 public) |
| **SEC-SSV-04** | Low | Stale EB liquidate lag; not free theft |

## Specter / hunt novel Highs

| Metric | Value |
|--------|-------|
| Novel High beyond SEC-SSV set | **0** |
| Hunt residual | `R-hunt-round3-null` closed |

## Park / skip (anti-dilution)

| Theme | Decision |
|-------|----------|
| Quota “10 Highs” | **Banned** |
| Soft Lazy-oracle alone | **Park** OOS_TRUST |
| Structural holes H1–H5 | Document only |
| Whitelist EOA bitmap footgun | Info / APPROVAL_CLASS |
| ADHD framework false-greens | Tooling review only — **not** product KIs |

---

## ★ STOP CONDITION (authoritative)

**Discovery waves stop** unless one of:

1. A **new root assumption** falsifies a residual `reopen_if` (not a rename of SEC-SSV-01…05).  
2. **Mainnet population** changes (e.g. non-empty pass-guard fee windows for 01; sticky SSV migrate surface growth for 05).  
3. **Code change** on a hot path (migrate / empty remove / executeOperatorFee / liquidate / syncFees).

**Do not:**

- Open multi-day open-ended fuzz after this freeze to invent Highs.  
- Launder Track B into Track A under a new name.  
- File Specter soft spice / plan matrices as severity.

**Allowed after freeze:** evidence reverify, mainnet re-pin, packaging, kill-blind only if time-boxed with refuse-before-polish.

---

## Evidence

- KIs: `proof/known-issues/SEC-SSV-0{1..5}.yaml`
- Immunefi pack: `docs/audit/immunefi/` (01 / 03 / 05 only)
- Economic bounds: `docs/audit/sec-ssv-05-economic-bounds.md`
- Mainnet precheck: `docs/audit/sec-ssv-01-mainnet-precheck.md`
- Bindings: [evidence-bindings.md](./evidence-bindings.md)
- Prod pin: [prod-config-bind.md](./prod-config-bind.md)
