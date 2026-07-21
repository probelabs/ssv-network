# SEC-SSV-01 PoC (secret gist)

**Issue:** Incomplete `UPGRADE_TIMESTAMP` guard + no increase-limit on `executeOperatorFee`  
**Severity:** Medium  

---

## Gist contents

| File | Purpose |
|------|---------|
| `README.md` | This file |
| `sec-ssv-01-upgrade-fee-guard.test.ts` | Hardhat PoC (4 tests) |

Report/KI YAML are **not** in this gist (repo-only).

---

## How to run

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0
npm ci

mkdir -p test/integration/audit
cp /path/to/sec-ssv-01-upgrade-fee-guard.test.ts \
   test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts

npx hardhat test test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts
```

**Required path:** `test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts`  
**Expected:** **4 passing**

### Harness note

`mockSetOperatorFeeChangeRequest` is upstream (`contracts/test/harness/SSVOperatorsHarness.sol`), loaded via `ssvOperatorsHarnessFixture`. No custom contracts in this gist.

### What the tests prove

1. Guard works when `beginTime <= UPGRADE_TIMESTAMP`  
2. Guard misses when `beginTime > UPGRADE_TIMESTAMP`  
3. Declare rejects 5× increase; execute accepts injected request  
4. Min→max (~43k×) execute without declare increase-limit  

Live caveat: check mainnet pending fee-request map before claiming current exploitability.
