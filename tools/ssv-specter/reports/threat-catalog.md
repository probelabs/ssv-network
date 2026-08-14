# SSV Specter — Threat Catalog

Catalog size: **22** (append-only). Spice ≠ severity.

| Spice | ID | Actor | Impact | Residual |
|------:|----|-------|--------|----------|
| 99 | `HZ_G1_ETH_UNDERFUND` | Untrusted | ConservationBreak | R-specter-domain-conservation |
| 96 | `HZ_SEC_SSV_05_PHANTOM_MIGRATE` | Untrusted | KnownKI | SEC-SSV-05 / R-sec-ssv-05-phantom-migrate |
| 95 | `HZ_G2_CSSV_1_1` | Untrusted | ConservationBreak | R-specter-domain-conservation |
| 94 | `HZ_SEC_SSV_03_EB_RESET` | Untrusted | KnownKI | SEC-SSV-03 / R-sec-ssv-03-eb-reset |
| 92 | `HZ_ORACLE_UNDER_QUORUM` | SemiTrusted | UntrustedValueTheft | R-oracle-quorum-boundary |
| 90 | `HZ_G0_PACKING_THEFT` | Untrusted | ConservationBreak | R-precision-lattice-entrypoints |
| 88 | `HZ_SEC_SSV_01_UPGRADE_FEE` | SemiTrusted | KnownKI | SEC-SSV-01 / R-sec-ssv-01-upgrade-fee |
| 87 | `HZ_ORACLE_MONO_BLOCK` | SemiTrusted | ConservationBreak | R-oracle-quorum-boundary |
| 86 | `HZ_CSSV_REENTRANCY` | Untrusted | UntrustedValueTheft | anti-fuzzer-H5 |
| 85 | `HZ_G6_ACC_MONO` | Untrusted | ConservationBreak | R-specter-domain-conservation |
| 84 | `HZ_ORACLE_EB_BOUNDS` | SemiTrusted | ConservationBreak | R-oracle-quorum-boundary |
| 82 | `HZ_CROSS_CLUSTER_VUNITS` | Untrusted | UntrustedValueTheft | anti-fuzzer-H4 |
| 80 | `HZ_SEC_SSV_04_STALE_LIQ` | Untrusted | KnownKI | SEC-SSV-04 / R-sec-ssv-04-stale-liq |
| 78 | `HZ_DUAL_DENOM_MUTEX` | Untrusted | ConservationBreak | R-specter-domain-conservation |
| 75 | `HZ_ASYMMETRY_ONE_SIDE` | Untrusted | ConservationBreak | R-specter-domain-conservation |
| 72 | `HZ_SEC_SSV_02_EMPTY_CSSV` | Untrusted | KnownKI | SEC-SSV-02 / R-sec-ssv-02-empty-cssv |
| 70 | `HZ_LAZY_ORACLE_DILUTION` | Trusted | DilutionTrustGated | SEC-SSV-04 / OOS_TRUST |
| 68 | `HZ_NETWORK_FEE_INDEX_DRIFT` | Untrusted | DilutionTrustGated | R-specter-domain-conservation |
| 65 | `HZ_OP_SET_SHAPE` | Untrusted | ConservationBreak | R-specter-domain-conservation |
| 55 | `HZ_MAINNET_FEE_DUST` | Untrusted | DilutionTrustGated | anti-fuzzer-H2 |
| 45 | `HZ_SOFT_UNDERBURN` | Untrusted | DilutionTrustGated | R-specter-domain-conservation |
| 40 | `HZ_OPERATOR_FEE_FOOTGUN` | SemiTrusted | SelfHarm | APPROVAL_CLASS |

## Hard vs soft discipline

- **Hard:** ConservationBreak, UntrustedValueTheft → CI fail / finding
- **Soft:** DilutionTrustGated, SelfHarm, KnownKI refile → telemetry / residual park
- **Never invent Highs** from soft Lazy-oracle undercharge alone
