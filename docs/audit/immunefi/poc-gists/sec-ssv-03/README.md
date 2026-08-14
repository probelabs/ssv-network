# SEC-SSV-03 PoC (secret gist)

**Issue:** Empty ETH-cluster validator remove zeros explicit effective balance; re-register undercharges operator/network fees (up to **64×** at MAX_EB) until oracle restores EB.

**Proposed severity:** Medium (griefing / theft of service).  
**Known-issue check:** Quantstamp residual **SSV-4** may be team-accepted — confirm Immunefi exclusions before submit.

Do **not** treat this gist as the full audit report or known-issue YAML. Attach the report/KI in the Immunefi form or keep them private outside the gist.

---

## Gist contents

| File | Purpose |
|------|---------|
| `README.md` | This file — setup and run instructions |
| `sec-ssv-03-eb-reset-fee-undercharge.test.ts` | Hardhat integration PoC (**6 tests**) |

---

## How to run

### 1. Get the target repo

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0   # or the commit under review
npm ci
```

### 2. Copy the PoC test into the repo

```bash
mkdir -p test/integration/audit
cp /path/to/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
   test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

**Required path in-tree:**

```text
ssv-network/
  test/
    integration/
      audit/
        sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

The test imports existing helpers under `test/setup/`, `test/common/`, and `test/helpers/` — no other PoC files are required.

### 3. Run the suite

```bash
npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

**Expected:** **6 passing**.

```text
✔ Clears explicit EB when last validators are removed (production EB path)
✔ re-register after empty does not restore explicit EB (stays implicit)
✔ fee burn after EB reset is lower than with preserved high EB (undercharge)
✔ WORST CASE: MAX_EB (2048 ETH/val) vs implicit baseline → ~64× fee undercharge
✔ WORST CASE: after reset, liquidation threshold uses low implicit vUnits (softer liq)
✔ PRODUCTION E2E: full network + real oracle root + empty/re-reg undercharge
```

### One-liner

```bash
cd /path/to/ssv-network && \
  mkdir -p test/integration/audit && \
  cp /path/to/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
     test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts && \
  npm ci && \
  npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

---

## What each test proves

| # | Layer | Proof |
|---|--------|--------|
| 1 | Mechanism | ETH empty remove zeros explicit `clusterEB.vUnits` (production `updateClusterBalance` for setup) |
| 2 | Mechanism | Re-register after empty leaves snapshot at 0 (implicit 32 ETH/val) |
| 3 | Accounting | Fee burn after reset **&lt;** preserved high-EB counterfactual (~4× at 128 ETH) |
| 4 | Worst case | MAX_EB 2048 vs 32 → **~64×** undercharge |
| 5 | Worst case | Liquidation threshold uses same low `getVUnits` (softer liq) |
| 6 | **PRODUCTION E2E** | Full `SSVNetwork` proxy + **real oracle `commitRoot` quorum** + production `updateClusterBalance` → empty → re-reg → undercharge vs preserved path on a second owner |

Harness tests 1–5 use `ssvClustersHarnessFixture` + `mockSetEBRoot` only to stage oracle roots (upstream harness). Test 6 does **not** use the clusters harness — full network + real oracles.

---

## Preconditions

- Cluster owner can empty all validators and re-register (unprivileged).
- Explicit EB was set at least once via oracle / `updateClusterBalance`.
- Window of undercharge = time until a new root leaf is applied for that cluster (`minBlocksBetweenUpdates=0` on mainnet → limited by oracle include latency + permissionless update).

---

## Contrast with SEC-SSV-05 (High)

| | SEC-SSV-03 (this) | SEC-SSV-05 |
|--|-------------------|------------|
| Version | **ETH** empty remove | **SSV** empty remove |
| EB after empty | **Zeros** | **Sticky** |
| Impact | Fee **undercharge** | Phantom units **over-credit** + shared-pool drain |
| Severity | Medium | High |

---

## Scope

Smart Contract · SSV Network proxy · impact **griefing / theft of service** (operator + network fee underpayment).  
Program: https://immunefi.com/bug-bounty/ssvnetwork/scope/
