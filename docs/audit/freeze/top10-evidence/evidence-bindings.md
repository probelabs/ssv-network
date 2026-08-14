# Evidence bindings (freeze 2026-07-22)

Pin tests and digests so a third party can re-verify without rediscovery.

## Live / Hardhat

| Residual | Command | Primary path |
|----------|---------|--------------|
| SEC-SSV-01 | `NO_GAS_ENFORCE=true npx hardhat test test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts` | upgrade fee guard |
| SEC-SSV-03 | `NO_GAS_ENFORCE=true npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts` | ETH empty reset |
| SEC-SSV-04 | `NO_GAS_ENFORCE=true npx hardhat test test/integration/audit/sec-ssv-04-stale-eb-liquidate.test.ts` | liquidate vs latest root |
| SEC-SSV-05 | `NO_GAS_ENFORCE=true npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts` | sticky migrate |
| Campaign 06 all KIs | `npx hardhat test test/pentest/campaigns/06-ki-regression.campaign.test.ts` | live residual board |
| Specter fast CI | `bash scripts/ci-ssv-specter.sh fast` | validation + cx + 06–09 + sticky |
| All Med+ PoCs | see freeze log | 01+03+04+05 = 19 tests |

## Digests (freeze pin)

| Artifact | sha256 / commit | Date |
|----------|-----------------|------|
| `git rev-parse HEAD` | `65d79eb27d189278cc6bf4ee2415996f80621a11` | 2026-07-22 |
| SEC-SSV-01 integration test | `387b355afc43eb826c73206434d8d6227dbd4d40ae8cda4f64de414cbba6cc97` | 2026-07-22 |
| SEC-SSV-03 integration test | `77d876eb7bf1bd44e9a44c1ae5929f7d2f0e9b209f9e410bd2f88a7c24fd5698` | 2026-07-22 |
| SEC-SSV-04 integration test | `0811368efd7c2f25eaed4b4057869209db15cee0e1a3845fc7982de56c374f1a` | 2026-07-22 |
| SEC-SSV-05 integration test | `481819d226fff04771b2c1ffb4a38ab7839bb57e3c94cbca652e93329549d52a` | 2026-07-22 |
| Specter twin simulator | `82b554b603e0e412cfee539e27ba3e27b390f9e2411239253e7e01f5d292f7bb` | 2026-07-22 |
| Immunefi gists | `docs/audit/immunefi/poc-gist-urls.txt` | private |

## Mainnet pin

| Item | Location |
|------|----------|
| Protocol params | [prod-config-bind.md](./prod-config-bind.md) |
| SEC-SSV-01 pending fees | [mainnet-pending-fees-sample.txt](./mainnet-pending-fees-sample.txt) + `docs/audit/sec-ssv-01-mainnet-precheck.md` |

## Re-verify steps

1. `npm ci` (or `npm install`)
2. `npx hardhat compile`
3. Run the four integration audit commands above (expect green).
4. `bash scripts/ci-ssv-specter.sh fast`
5. Confirm SUBMIT-SET-DECISION Track A = 05 / 01 / 03 only for Immunefi.
