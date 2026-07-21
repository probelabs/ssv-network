# Immunefi submission pack (SSV Network Med+)

**Disclosure:** private (KIs `disclosure: private`). Gists are **secret** (not public).

| ID | Severity | Report (local only) | Secret PoC gist |
|----|----------|---------------------|-----------------|
| **SEC-SSV-01** | Medium | [SEC-SSV-01-immunefi-report.md](./SEC-SSV-01-immunefi-report.md) | https://gist.github.com/buger/871baf4cb5bdda361ab29d5edc8872f6 |
| **SEC-SSV-03** | Medium | [SEC-SSV-03-immunefi-report.md](./SEC-SSV-03-immunefi-report.md) | https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8 |
| **SEC-SSV-05** | **High** | [SEC-SSV-05-immunefi-report.md](./SEC-SSV-05-immunefi-report.md) | https://gist.github.com/buger/2f845a13aea65a64c1dc35ba3e5d2bc3 |

**All three secret gists:** `README.md` + test `.ts` only (no KI yaml, no full report).  
Reports/KI stay in-repo. PoC: copy test → `test/integration/audit/` then Hardhat (see each gist README).

## Form packs (paste into Immunefi)

| ID | Description | PoC field |
|----|-------------|-----------|
| 01 | [SEC-SSV-01-immunefi-form-description.md](./SEC-SSV-01-immunefi-form-description.md) | [SEC-SSV-01-immunefi-form-poc.md](./SEC-SSV-01-immunefi-form-poc.md) |
| 03 | [SEC-SSV-03-immunefi-form-description.md](./SEC-SSV-03-immunefi-form-description.md) | [SEC-SSV-03-immunefi-form-poc.md](./SEC-SSV-03-immunefi-form-poc.md) |
| 05 | [SEC-SSV-05-immunefi-form-description.md](./SEC-SSV-05-immunefi-form-description.md) | [SEC-SSV-05-immunefi-form-poc.md](./SEC-SSV-05-immunefi-form-poc.md) |

**Medium validation write-up:** [mid-issues-validation.md](./mid-issues-validation.md)

## KI files (full schema)

- `proof/known-issues/SEC-SSV-01.yaml`
- `proof/known-issues/SEC-SSV-03.yaml`
- `proof/known-issues/SEC-SSV-05.yaml`

## Local PoC staging (mirrors gist contents)

- `docs/audit/immunefi/poc-gists/sec-ssv-01/`
- `docs/audit/immunefi/poc-gists/sec-ssv-03/`
- `docs/audit/immunefi/poc-gists/sec-ssv-05/`

## Run all PoCs

```bash
npx hardhat test \
  test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts \
  test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
# → 4 + 5 + 6 = 15 passing
```

## Pre-submit checklist

- [ ] SEC-SSV-01: check mainnet pending `operatorFeeChangeRequests` population
- [ ] SEC-SSV-03: check Immunefi known-issue list for Quantstamp SSV-4
- [ ] SEC-SSV-05: confirm remaining SSV migration surface / sticky EB population if claiming live funds-at-risk
- [ ] Attach secret gist links only in Immunefi private submission (do not tweet / public issue)
- [ ] Do not force-push or open public PR with these KIs while `disclosure: private`
