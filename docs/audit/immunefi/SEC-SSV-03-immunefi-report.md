# Immunefi Report — SEC-SSV-03

**Program:** [SSV Network](https://immunefi.com/bug-bounty/ssvnetwork/)  
**Internal ID:** SEC-SSV-03  
**Recommended severity:** **Medium**  
**Impact title:** Griefing (theft of service / fee underpayment)  
**Primacy of Impact:** Yes  
**Known-issue check:** Quantstamp residual **SSV-4** (team-accepted in v2 notes) — confirm Immunefi exclusions before submit  

---

## 1. Title (submit as-is)

**Empty ETH-cluster validator remove zeros explicit effective balance; re-register undercharges operator/network fees up to 64× until oracle restores EB**

---

## 2. Summary (≤5 sentences)

When an ETH cluster has an explicit effective-balance snapshot (`clusterEB.vUnits > 0`) and the owner removes all validators, the ETH remove path sets `ebSnapshot.vUnits = 0`. Re-registration only bumps the snapshot if `vUnits > 0`, so the cluster stays on the **implicit 32 ETH/validator** baseline. `getVUnits` then understates burn and liquidation thresholds until `updateClusterBalance` restores true EB. At **MAX_EB (2048 ETH/val)** this is up to **64×** fee undercharge. Unprivileged **cluster owner**; losers are operators and network fee recipients (not free principal mint).

---

## 3. Vulnerability details

### Root cause chain

| Step | Behavior | Location |
|------|----------|----------|
| 1 | Explicit EB set | `updateClusterBalance` → `clusterEB.vUnits` |
| 2 | Empty ETH remove | Subtract baseline; if `vc==0`, clear deviation and **set vUnits=0** | `SSVValidators` VERSION_ETH |
| 3 | Re-register | `if (ebSnapshot.vUnits > 0) vUnits += baseline` — **no-op when zero** |
| 4 | Fees / liq | `getVUnits` → implicit `validatorCount × BPS` when snapshot is 0 |
| 5 | Dual effect | Undercharge burn **and** softer liquidation threshold |

Opposite of **SEC-SSV-05** (SSV remove leaves sticky EB → phantom over-credit on migrate).

### Affected code

- `contracts/modules/SSVValidators.sol` — ETH branch of `_bulkRemoveValidator`, registration EB bump  
- `contracts/libraries/ClusterLib.sol` — `getVUnits`, `updateBalanceWithEB`, `isLiquidatableWithEB`

### Attack path (actionable)

1. Cluster owner has high explicit EB (oracle / `updateClusterBalance`).
2. `bulkRemoveValidator` all keys → `validatorCount=0`, `vUnits=0`.
3. `bulkRegisterValidator` / `registerValidator` new keys with deposit.
4. Until someone applies a fresh EB proof: pay **baseline** burn while true stake may still be max-EB.
5. Optional: enjoy softer liquidation threshold on the same low vUnits.
6. Repeat after each oracle restore if ops cost is acceptable.

### Worst case scale

| Metric | Value |
|--------|-------|
| MAX_EB / DEFAULT | 2048 / 32 = **64×** |
| Dual effect | Fee undercharge **and** softer liq threshold |
| Window | Oracle cadence (mainnet `minBlocksBetweenUpdates=0` → limited by root include latency) |

---

## 4. Impact (Immunefi mapping)

| Claim | Mapping |
|-------|---------|
| Underpay operators + network fee | **Medium — Griefing** / theft of service |
| Softer liquidation vs true EB | Same Medium economic grief |

**Not claimed:** Direct theft of user principal; Critical insolvency; free mint.

---

## 5. Recommended fix (actionable)

1. On empty remove: retain `lastKnownEBPerValidator` (or keep non-zero floor until oracle update).
2. On re-register after empty: seed `vUnits = lastKnown × newCount` until proof.
3. Or: require `updateClusterBalance` before first register after explicit EB wipe.
4. Keep burn and liquidatable on the same vUnits source (already true — fix the source).

---

## 6. Proof of Concept

**Secret gist (PoC only — test + run instructions):**  
https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8  

Gist files: `README.md`, `sec-ssv-03-eb-reset-fee-undercharge.test.ts` (no KI/report).

```bash
# 1) Clone audited ssv-network
git clone https://github.com/ssvlabs/ssv-network.git && cd ssv-network
git checkout v2.0.0   # or commit under review
npm ci

# 2) Copy gist test into the tree
mkdir -p test/integration/audit
cp /path/to/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
   test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts

# 3) Run
npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

**Expected:** **6 passing** (5 harness/mechanism + 1 **PRODUCTION E2E** with full network, real oracle `commitRoot` quorum, production `updateClusterBalance`, empty/re-reg undercharge).

---

## 7. References

- KI: `proof/known-issues/SEC-SSV-03.yaml`
- Confidence: `docs/audit/med-high-confidence.md`
- Package quality bar: `docs/audit/immunefi/PACKAGE-QUALITY-BAR.md`
- Contrast High: SEC-SSV-05 sticky SSV path
