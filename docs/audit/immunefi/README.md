# Immunefi submission pack (SSV Network Med+)

**Disclosure:** private (KIs `disclosure: private`). Gists are **secret** (not public).

## ★ Ship set only (anti-dilution)

Submit **only** active ship items. Do **not** pad with Low or Immunefi-known issues.

| ID | Severity | Report (local only) | Secret PoC gist |
|----|----------|---------------------|-----------------|
| **SEC-SSV-05** | **High** (empty; closed prior knowledge #614) | [SEC-SSV-05-immunefi-report.md](./SEC-SSV-05-immunefi-report.md) | https://gist.github.com/buger/2f845a13aea65a64c1dc35ba3e5d2bc3 |
| **SEC-SSV-05 PARTIAL** | **Medium** (incomplete #614) | [SEC-SSV-05-PARTIAL-immunefi-report.md](./SEC-SSV-05-PARTIAL-immunefi-report.md) | https://gist.github.com/buger/46a55d88b56db329bbe232f97835d3fd |
| **SEC-SSV-01** | Medium (optional; live window empty) | [SEC-SSV-01-immunefi-report.md](./SEC-SSV-01-immunefi-report.md) | https://gist.github.com/buger/871baf4cb5bdda361ab29d5edc8872f6 |

**Order of presentation:** PARTIAL Medium (active residual); empty High historical only; 01 optional.

**Not in ship set (document only):**

| ID | Severity | Why park |
|----|----------|----------|
| **SEC-SSV-03** | Medium (mechanism) | **Immunefi do_not_submit** — Known Issues accept baseline-for-new-validators until next root |
| SEC-SSV-02 | Low | Empty cSSV yield orphan (#630 public) |
| SEC-SSV-04 | Low | Stale EB liquidate lag |

## Form packs (paste into Immunefi)

| ID | Description | PoC field |
|----|-------------|-----------|
| 05 | [SEC-SSV-05-immunefi-form-description.md](./SEC-SSV-05-immunefi-form-description.md) | [SEC-SSV-05-immunefi-form-poc.md](./SEC-SSV-05-immunefi-form-poc.md) |
| 05 PARTIAL | [SEC-SSV-05-PARTIAL-immunefi-form-description.md](./SEC-SSV-05-PARTIAL-immunefi-form-description.md) | [SEC-SSV-05-PARTIAL-immunefi-form-poc.md](./SEC-SSV-05-PARTIAL-immunefi-form-poc.md) |
| 01 | [SEC-SSV-01-immunefi-form-description.md](./SEC-SSV-01-immunefi-form-description.md) | [SEC-SSV-01-immunefi-form-poc.md](./SEC-SSV-01-immunefi-form-poc.md) |
| 03 | [SEC-SSV-03-immunefi-form-description.md](./SEC-SSV-03-immunefi-form-description.md) | [SEC-SSV-03-immunefi-form-poc.md](./SEC-SSV-03-immunefi-form-poc.md) |

**Unassailable framing:** [UNASSAILABLE-SUBMISSION.md](./UNASSAILABLE-SUBMISSION.md)  
**Package quality bar (from High):** [PACKAGE-QUALITY-BAR.md](./PACKAGE-QUALITY-BAR.md)  
**Medium validation write-up:** [mid-issues-validation.md](./mid-issues-validation.md)  
**05 economic bounds:** [../sec-ssv-05-economic-bounds.md](../sec-ssv-05-economic-bounds.md)  
**01 mainnet precheck:** [../sec-ssv-01-mainnet-precheck.md](../sec-ssv-01-mainnet-precheck.md)

## KI files

- `proof/known-issues/SEC-SSV-05.yaml` (High empty + PARTIAL residual notes)
- `proof/known-issues/SEC-SSV-01.yaml` (Medium)
- `proof/known-issues/SEC-SSV-03.yaml` (**do_not_submit** — Immunefi known/accepted design)

## Local PoC staging

- `docs/audit/immunefi/poc-gists/sec-ssv-05/`
- `docs/audit/immunefi/poc-gists/sec-ssv-01/`
- `docs/audit/immunefi/poc-gists/sec-ssv-03/`

## Run ship-set PoCs

```bash
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
  test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts \
  test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

## Pre-submit checklist

- [x] SEC-SSV-01: mainnet pending map sample (partial) — see precheck doc; **0 open execute windows** on sample
- [x] SEC-SSV-03: **do_not_submit** — Immunefi Known Issues accept 32 ETH baseline until next root
- [x] SEC-SSV-03: lab PoC retained (6/6) for internal residual only
- [x] SEC-SSV-05 PARTIAL: submitted (secret gist 46a55d88…)
- [x] SEC-SSV-05 empty: closed prior knowledge #614
- [ ] Attach secret gist links only in Immunefi private submission
- [ ] Do not force-push or open public PR with these KIs while `disclosure: private`
- [x] Freeze stop condition: `docs/audit/freeze/top10-evidence/SUBMIT-SET-DECISION.md`
