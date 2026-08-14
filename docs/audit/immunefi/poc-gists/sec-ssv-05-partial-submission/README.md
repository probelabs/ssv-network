# SEC-SSV-05 PARTIAL PoC + submission pack (secret gist)

**Issue:** Incomplete PR #614 hotfix — SSV partial validator remove leaves sticky EB; migrate overstates operator/DAO deviation on **live** modules.

**Severity:** Medium (not High; empty path fixed).  
**Not a refile** of the closed empty sticky High.

Start at **`00-SUBMISSION-INDEX.md`** for the full file map and Immunefi form paste order.

---

## Quick run

```bash
git clone https://github.com/ssvlabs/ssv-network.git && cd ssv-network
git checkout v2.0.0 && npm ci
mkdir -p test/integration/audit
cp sec-ssv-05-sticky-eb-phantom-vunits.test.ts test/integration/audit/
cp sec-ssv-05-partial-live-hotfix-bytecode.test.ts test/integration/audit/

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

## Live population

Mainnet scan: **11** unmigrated VERSION_SSV clusters with event `validatorCount ≥ 2` (`sec-ssv-05-partial-population.json`).

---

## Create / update this secret gist

```bash
# Token needs gist write (classic: "gist" scope; fine-grained: Gists R/W)
export GH_TOKEN=ghp_...   # or github_pat_... with Gists: Read and write
./create-secret-gist.sh
```

Or UI: https://gist.github.com → secret gist → upload all files in this directory (except `create-secret-gist.sh` optional).

---

## Scope

Smart Contract · SSV Network proxy · Medium fee overcharge / theft of unclaimed yield.  
Program: https://immunefi.com/bug-bounty/ssvnetwork/scope/
