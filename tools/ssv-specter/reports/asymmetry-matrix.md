# SSV Denomination Asymmetry Matrix

| Operation | Aligned | KI | Residual |
|-----------|---------|----|----------|
| cluster fee settle on withdraw | true | — | ETH uses vUnits; SSV uses validatorCount — intentional asymm… |
| empty validator remove EB residual | false | SEC-SSV-03 / SEC-SSV-05 | ETH zeros/resets EB; SSV leaves sticky vUnits… |
| liquidate | unknown | SEC-SSV-04 | ETH liquidate may ignore latest EB root (SEC-SSV-04)… |
| operator fee declare/execute | false | SEC-SSV-01 | Pre-upgrade request execute as ETH scale (SEC-SSV-01)… |
| operator earnings withdraw | true | — | VERSION guard: wrong denom reverts InsufficientBalance… |
| network fee update | true | — | Independent indices; ensure no cross-write… |
| deposit | true | — | Both allow deposit when inactive (reactivation funding)… |
| migrateClusterToETH | unknown | SEC-SSV-05 | Phantom vUnits on empty sticky (SEC-SSV-05)… |
| updateClusterBalance (EB) | false | — | SSV ignores EB for fees until migrate… |
| staking fee sync | true | SEC-SSV-02 | totalSupply==0 skips accrual (SEC-SSV-02)… |

## Differential tests to implement/run
- **cluster fee settle on withdraw**: same blockDelta, compare burn ratio vs vUnits/validatorCount
- **empty validator remove EB residual**: empty-remove then read clusterEB.vUnits on both denoms
- **liquidate**: stale high EB then underfund; compare liquidatability
- **operator fee declare/execute**: inject fee request spanning upgrade; execute both denoms
- **operator earnings withdraw**: ETH-only operator calls SSV withdraw and vice versa
- **network fee update**: update ETH fee; assert SSV index unchanged
- **deposit**: deposit while liquidated; both credit balance
- **migrateClusterToETH**: shadow-ledger conservation of SSV refund + ETH open balance
- **updateClusterBalance (EB)**: same EB proof on SSV vs ETH cluster; compare balance burn
- **staking fee sync**: syncFees with 0 cSSV then stake; orphan watermark check