# SEC-SSV-03 — Immunefi form: Proof of Concept

## Proof of Concept (runnable)

### PoC package (secret gist)

https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8

Contents:

- `README.md` — setup / copy / run
- `sec-ssv-03-eb-reset-fee-undercharge.test.ts` — Hardhat suite (5 tests)

Uses **production** `updateClusterBalance`. Root seeding uses upstream harness `mockSetEBRoot` on `SSVClustersHarness` (already in repo). Not mock-only `mockSetClusterVUnits` for the undercharge path.

### Steps to reproduce

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0
npm ci

mkdir -p test/integration/audit
cp /path/to/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
   test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts

npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

### Expected result

**5 passing**

| Test | Shows |
|------|--------|
| Empty remove clears explicit EB | Production EB path |
| Re-register stays implicit | vUnits remains 0 |
| Fee undercharge vs preserved EB | High-EB burn > post-reset |
| MAX_EB worst case | ~**64×** undercharge (2048/32) |
| Softer liq threshold | Low implicit vUnits after reset |

### Notes

- Opposite of SEC-SSV-05 (SSV sticky EB on migrate).
- Check Immunefi known issues for Quantstamp **SSV-4**.

### One-liner

```text
Runnable Hardhat PoC (5 tests): https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8 — copy to test/integration/audit/ on ssv-network@v2.0.0, then npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts (expect 5 passing). Includes MAX_EB ~64× undercharge.
```
