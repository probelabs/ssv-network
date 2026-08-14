# Anti-fuzzer structural holes (≤5) — report pointer

**Source of truth (machine-checked):**

| Artifact | Path |
|----------|------|
| Hole index | [`tools/ssv-specter/anti-fuzzer/holes.ts`](../anti-fuzzer/holes.ts) |
| Human doc | [`tools/ssv-specter/anti-fuzzer/HOLES.md`](../anti-fuzzer/HOLES.md) |
| Forced suite map | [`tools/ssv-specter/anti-fuzzer/forced-suites.ts`](../anti-fuzzer/forced-suites.ts) |
| Validation | `test/pentest/validation/anti-fuzzer-holes.test.ts` |
| CX library | `test/pentest/cx/` (`CX_<ID>_<ShortName>.test.ts`) |

**Policy:** Full-green Specter/pen-test grammar ≠ full protocol coverage. Cap **≤5** holes (Tare `ANTI-FUZZER-STRUCTURAL-HOLES` port).

## Current holes (summary)

| Id | Surface | Forced suite |
|----|---------|--------------|
| **H1_COMMIT_ROOT_FULL_NETWORK** | Full SSVNetwork `commitRoot` under harness-only worlds (strict oracle) | `test/integration/SSVNetwork/commitRootUpdateClusterBalance.test.ts` |
| **H2_MAINNET_FORK_FEE_DUST** | Mainnet fork multi-block fee dust × many operators | `test/forked/v2.0.0/fullIntegrationForked.test.ts` |
| **H3_PRE_UPGRADE_FEE_REQUEST_SPAN** | Pre-upgrade `OperatorFeeChangeRequest` spanning `UPGRADE_TIMESTAMP` (SEC-SSV-01) | `test/pentest/campaigns/06-ki-regression.campaign.test.ts` |
| **H4_CROSS_CLUSTER_ETH_VUNITS_LEAK** | Shared-operator ethVUnits under concurrent owners | `test/pentest/campaigns/07-contaminated.campaign.test.ts` |
| **H5_CSSV_TRANSFER_HOOK_REENTRANCY** | cSSV transfer-hook reentrancy mid-reward (production CSSVToken) | `test/integration/SSVNetwork/staking.test.ts` |

See `HOLES.md` for why_invisible / reopen_if.

## Fast CI

```bash
npm run test:pentest:fast
# → scripts/ci-ssv-specter.sh fast
# validation + cx + specter-shadow + sticky + campaigns 06–08
```

Do **not** expand the angle backlog to “cover” holes with infinite cells. Prefer one forced suite per hole.
