# SEC-SSV-05 PoC (secret gist)

**Issue:** SSV sticky effective-balance after empty remove → `migrateClusterToETH{value:0}` injects phantom operator/DAO vUnits → unfunded earnings withdraw from shared proxy ETH.

**Proposed severity:** High (theft of unclaimed yield). See Immunefi submission write-up separately (not in this gist).

---

## Gist contents

| File | Purpose |
|------|---------|
| `README.md` | This file — setup and run instructions |
| `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` | Hardhat integration PoC (8 tests) |

Do **not** treat this gist as the full audit report or known-issue YAML. Attach the report/KI in the Immunefi form or keep them private outside the gist.

---

## How to run

### 1. Get the target repo

Use a local clone of **ssv-network** at (or near) **v2.0.0** / the audited commit:

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0   # or the commit under review
npm ci
```

### 2. Copy the PoC test into the repo

From this gist, save `sec-ssv-05-sticky-eb-phantom-vunits.test.ts`, then:

```bash
# Create the audit integration folder if missing
mkdir -p test/integration/audit

# Copy the gist test into place (exact path the Hardhat command expects)
cp /path/to/downloaded/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
   test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```

**Required path in-tree:**

```text
ssv-network/
  test/
    integration/
      audit/
        sec-ssv-05-sticky-eb-phantom-vunits.test.ts   ← put the file here
```

The test imports existing helpers under `test/setup/`, `test/common/`, and `test/helpers/` — no other PoC files are required.

### 3. Run the suite

```bash
npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```

**Expected:** **8 passing**.

```text
✔ SSV bulkRemove leaves sticky clusterEB.vUnits when empty
✔ zero-value empty migrate accepted (not liquidatable at vc==0)
✔ PARTIAL: SSV remove-one leaves sticky vUnits; migrate overstates deviation
✔ empty migrate injects full sticky vUnits as DAO/operator deviation
✔ WORST CASE: MAX_EB sticky units → phantom operator earnings without cluster collateral
✔ CONFIDENCE: phantom earnings withdraw drains shared ETH funded by victim cluster
✔ PRODUCTION E2E: legacy upgrade + real EB proof + distinct-operator victim + production withdrawal
✔ PRODUCTION E2E PARTIAL: remove-one sticky + migrate overcharge + production withdraw
```

### One-liner (if gist files are already on disk)

```bash
cd /path/to/ssv-network && \
  mkdir -p test/integration/audit && \
  cp /path/to/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
     test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts && \
  npm ci && \
  npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```

---

## Preconditions (what the PoC assumes)

- Attacker operators + matching **unmigrated SSV** cluster exist **before** v2 (test 6 builds this; tests 1–5 use harness mocks).
- After v2, while the SSV cluster is still nonempty, a committed oracle proof can write a nonzero explicit `clusterEB.vUnits` (test 6 uses a real root; harness tests seed vUnits).
- Profit via operator withdraw requires attacker-controlled live operators with ETH fee (defaults applied on first ETH path / migrate).
- MAX_EB is scale only; explicit **32 ETH** EB is enough for the production E2E mechanism proof.

---

## What each test proves

1. **Harness:** SSV empty remove leaves sticky `clusterEB.vUnits`.
2. **Harness:** `migrateClusterToETH{value:0}` allowed when `validatorCount == 0`.
3. **Harness PARTIAL:** remove-one leaves sticky; migrate overstates deviation
4. **Harness:** Full sticky units become DAO + operator deviation (no ETH validator count from empty migrate).
4. **Harness:** MAX_EB (`640_000` vUnits) phantom accrual with no cluster collateral for that window.
5. **Harness:** Shared-pool drain via withdraw helper (same `CoreLib.transferBalance` pattern as production).
6. **Production E2E:** pre-v2 SSV-scale operator fee (`OP_SSV_FEE_UNPACKED = 10e9`), real upgrade, real EB root, empty remove + migrate, **victim on a different operator set**, production `withdrawAllOperatorEarnings`.

---

## Persistence note

- Third parties cannot liquidate `vc == 0` empty migrated clusters.
- Operationally sticky if oracles omit empty-cluster leaves.
- Not hard-permanent: a committed `(clusterId, effectiveBalance = 0)` leaf + `updateClusterBalance` can clear phantom units.

---

## Scope

Smart Contract · SSV Network proxy · impact **theft of unclaimed yield** (and optional temporary freeze of claims).  
Program: https://immunefi.com/bug-bounty/ssvnetwork/scope/


## Live mainnet (honest)

- Empty path: fixed by hotfix modules (2026-05-06).
- PARTIAL path: still open — companion suite `sec-ssv-05-partial-live-hotfix-bytecode.test.ts` etches live runtime codehashes.
