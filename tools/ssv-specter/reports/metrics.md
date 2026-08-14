# SSV Specter — Metrics Dump

Generated: 2026-07-22T10:13:13.004Z

## Catalog
- hazards: **22**
- templates: **11**
- top spice: HZ_G1_ETH_UNDERFUND(99), HZ_SEC_SSV_05_PHANTOM_MIGRATE(96), HZ_G2_CSSV_1_1(95), HZ_SEC_SSV_03_EB_RESET(94), HZ_ORACLE_UNDER_QUORUM(92), HZ_G0_PACKING_THEFT(90), HZ_SEC_SSV_01_UPGRADE_FEE(88), HZ_ORACLE_MONO_BLOCK(87)

## Structural holes
- count: **5** / max 5
- ids: H1_COMMIT_ROOT_FULL_NETWORK, H2_MAINNET_FORK_FEE_DUST, H3_PRE_UPGRADE_FEE_REQUEST_SPAN, H4_CROSS_CLUSTER_ETH_VUNITS_LEAK, H5_CSSV_TRANSFER_HOOK_REENTRANCY

## Walks
- canonical sticky: 6
- scripted: 14
- biased weight total: 104 (critical share 61.5%, ok=true)

## Instruments
- lattice: 9 entrypoints, 255 points, reject-expected 168
- oracle coalitions: 15 (below=5000, at=7500)
- asymmetry unaligned rows: 3

## Discipline
- spice ≠ severity: true
- max structural holes: 5
- novel High quota banned: true

```json
{
  "generatedAt": "2026-07-22T10:13:13.004Z",
  "catalog": {
    "hazards": 22,
    "templates": 11,
    "topSpice": [
      {
        "id": "HZ_G1_ETH_UNDERFUND",
        "spice": 99
      },
      {
        "id": "HZ_SEC_SSV_05_PHANTOM_MIGRATE",
        "spice": 96
      },
      {
        "id": "HZ_G2_CSSV_1_1",
        "spice": 95
      },
      {
        "id": "HZ_SEC_SSV_03_EB_RESET",
        "spice": 94
      },
      {
        "id": "HZ_ORACLE_UNDER_QUORUM",
        "spice": 92
      },
      {
        "id": "HZ_G0_PACKING_THEFT",
        "spice": 90
      },
      {
        "id": "HZ_SEC_SSV_01_UPGRADE_FEE",
        "spice": 88
      },
      {
        "id": "HZ_ORACLE_MONO_BLOCK",
        "spice": 87
      }
    ]
  },
  "structuralHoles": {
    "count": 5,
    "max": 5,
    "ids": [
      "H1_COMMIT_ROOT_FULL_NETWORK",
      "H2_MAINNET_FORK_FEE_DUST",
      "H3_PRE_UPGRADE_FEE_REQUEST_SPAN",
      "H4_CROSS_CLUSTER_ETH_VUNITS_LEAK",
      "H5_CSSV_TRANSFER_HOOK_REENTRANCY"
    ]
  },
  "walks": {
    "canonicalSticky": 6,
    "scripted": 14,
    "biasedTotalWeight": 104,
    "biasOk": true,
    "criticalShare": 0.6153846153846154
  },
  "instruments": {
    "latticeEntrypoints": 9,
    "latticePoints": 255,
    "latticeRejectExpected": 168,
    "oracleCoalitions": 15,
    "oracleBoundaryBelow": 5000,
    "oracleBoundaryAt": 7500,
    "asymmetryUnaligned": 3
  },
  "discipline": {
    "spiceIsNotSeverity": true,
    "maxStructuralHoles": 5,
    "novelHighQuotaBanned": true
  }
}
```
