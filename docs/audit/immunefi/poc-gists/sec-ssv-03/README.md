# SEC-SSV-03 PoC (secret gist)

**Issue:** Empty ETH remove zeros explicit EB → re-register fee undercharge (up to 64×)  
**Severity:** Medium  

---

## Gist contents

| File | Purpose |
|------|---------|
| `README.md` | This file |
| `sec-ssv-03-eb-reset-fee-undercharge.test.ts` | Hardhat PoC (5 tests) |

Report/KI YAML are **not** in this gist (repo-only).

---

## How to run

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

**Required path:** `test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts`  
**Expected:** **5 passing**

### Harness note

Uses **production** `updateClusterBalance`. `mockSetEBRoot` is upstream harness for oracle roots (`SSVClustersHarness`). Not mock-only vUnits for the undercharge proof.

### What the tests prove

1. Empty remove clears explicit EB  
2. Re-register stays implicit  
3. Fee burn undercharges vs preserved high EB  
4. MAX_EB → ~**64×** undercharge  
5. Softer liquidation threshold after reset  

Check program known issues for Quantstamp **SSV-4**. Opposite surface from SEC-SSV-05 (SSV sticky EB).
