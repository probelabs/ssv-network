# SEC-SSV-05 PARTIAL PoC (secret gist)

**Issue:** Incomplete PR #614 hotfix — SSV partial validator remove leaves sticky EB; migrate overstates operator/DAO deviation on **live** modules.

**Severity:** Medium (not High; empty path fixed).  
**Not a refile** of the closed empty sticky High.

---

## Files

| File | Purpose |
|------|---------|
| `README.md` | This file |
| `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` | Mechanism + ADHD honesty gates + PRODUCTION E2E PARTIAL |
| `sec-ssv-05-partial-live-hotfix-bytecode.test.ts` | Etch live mainnet hotfix bytecode; empty CONTROL + PARTIAL |

---

## Run

```bash
git clone https://github.com/ssvlabs/ssv-network.git && cd ssv-network
git checkout v2.0.0 && npm ci
mkdir -p test/integration/audit
cp sec-ssv-05-*.test.ts test/integration/audit/

NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts
```

**Expected:** Suite A all green (incl. ADHD CONTROL/CONTRAPOSITIVE/ECONOMIC + PRODUCTION E2E PARTIAL); Suite B **3 passing**.

### What must pass for submission quality

1. **CONTROL empty on live code** — proves etched modules are real hotfix (empty fixed).  
2. **PARTIAL on live code** — proves residual still open.  
3. **ADHD CONTROL** — rescale sticky → honest only (root = missing scale).  
4. **ADHD CONTRAPOSITIVE** — zero sticky → no excess (migrate not always wrong).  
5. **PRODUCTION E2E PARTIAL** — real upgrade + oracle + production withdraw.

---

## Live population (external artifact)

Mainnet scan found **11** unmigrated VERSION_SSV clusters with event `validatorCount ≥ 2` (see team report / `sec-ssv-05-partial-population.json`).

---

## Scope

Smart Contract · SSV Network proxy · Medium fee overcharge / theft of unclaimed yield.  
Program: https://immunefi.com/bug-bounty/ssvnetwork/scope/
