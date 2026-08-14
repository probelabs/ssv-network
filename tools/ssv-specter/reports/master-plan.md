# SSV Specter — Master Plan

Specialized instruments (not generic Echidna/Foundry wrappers):
1. **Shadow Ledger** — SPEC formula mirror for differential accounting
2. **Sticky Grammar** — empty/migrate/EB path generator for SEC-SSV-03/05
3. **Precision Lattice** — packing residue classes (1e5 / 1e7)
4. **Oracle Coalition** — weighted quorum boundary schedules
5. **Asymmetry Matrix** — SSV vs ETH path duals
6. **Twin World** — offline dual-ledger simulator

## Counts
- sticky paths: 30 (6 canonical)
- lattice entrypoints: 9, points: 255 (expect reject 168)
- oracle coalitions (4 slots): 15
- asymmetry unaligned rows: 3

## Why this is different
Everyone running the same generic fuzzer converges on the same shallow bugs.
Specter encodes *SSV-only* structure: dual denomination, vUnits ceil, sticky EB,
upgrade-horizon fee words, packing scales, and weighted oracle keys.
