# Production / protocol config bind (SSV mainnet)

**Date:** 2026-07-22  
**RPC:** `https://ethereum.publicnode.com`  
**Sources:** live `cast call` + `deployments/mainnet/deployment-attestation.json`

## 1. Deployment pin

| Field | Value |
|-------|--------|
| chainId | 1 |
| ssvNetworkProxy | `0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1` |
| ssvNetworkViews | `0xafE830B6Ee262ba11cce5F32fDCd760FFE6a66e4` |
| ssvToken | `0x9D65fF81a3c488d585bBfb0Bfe3c7707c7917f54` |
| CSSVToken | `0xe018D31F120A637828F46aFD6c64EC099d960546` |
| version (live) | **v2.0.0** |
| UPGRADE_TIMESTAMP | **1776672000** (2026-04-20 UTC) |
| deploy block (attestation) | 24912723 |
| live block (this pin) | ~25587842 |
| pinnedAt | 2026-07-22 |

## 2. Live protocol parameters

| Parameter | Live | Attestation |
|-----------|------|-------------|
| eth network fee (raw view) | 3366600000 | 3366600000 |
| min liquidation collateral ETH | 324862599900000 | 324862599900000 |
| liquidation threshold period | 42960 | 42960 |
| max operator ETH fee | 5336500000 | 5336500000 |
| min operator ETH fee | (config 10000000) | 10000000 |
| fee increase limit (bps-ish) | 1000 | — |
| quorumBps | 7500 (config) | 7500 |
| cooldownDuration | 604800 (config) | 604800 |
| oracles | 4 equal slots (config) | 1..4 addresses in attestation |
| minBlocksBetweenUpdates | 0 (config) | 0 |
| network validators (view) | ~65801 | — |

## 3. Severity use

- Lattice / packing theory → scale against **live fee magnitudes**.  
- SEC-SSV-01 → **pending fee map** vs UPGRADE_TIMESTAMP (see `sec-ssv-01-mainnet-precheck.md`).  
- Oracle coalition → 4-slot equal weight + 75% quorum as deployed.  
- Soft Lazy residual → ops freshness, not auto High.

## 4. Re-bind recipe

```bash
export RPC=https://ethereum.publicnode.com
export VIEWS=0xafE830B6Ee262ba11cce5F32fDCd760FFE6a66e4
cast call $VIEWS "getNetworkFee()(uint256)" --rpc-url $RPC
cast call $VIEWS "getLiquidationThresholdPeriod()(uint64)" --rpc-url $RPC
cast call $VIEWS "getMinimumLiquidationCollateral()(uint256)" --rpc-url $RPC
cast call $VIEWS "getMaximumOperatorFee()(uint256)" --rpc-url $RPC
cast call $VIEWS "getOperatorFeeIncreaseLimit()(uint64)" --rpc-url $RPC
cast call 0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1 "getVersion()(string)" --rpc-url $RPC
```
