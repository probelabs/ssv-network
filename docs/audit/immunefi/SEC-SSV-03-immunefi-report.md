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

### Root cause

| Step | Code behavior |
|------|----------------|
| Explicit EB set | `updateClusterBalance` writes `clusterEB.vUnits` |
| Empty ETH remove | Subtract baseline; if `validatorCount==0`, clear remaining deviation and **set vUnits=0** |
| Re-register | `if (ebSnapshot.vUnits > 0) vUnits += baseline` — **no-op when zero** |
| Fees / liq | `getVUnits` → implicit `validatorCount × BPS` when snapshot is 0 |

Opposite of **SEC-SSV-05** (SSV remove leaves sticky EB).

### Affected code

- `contracts/modules/SSVValidators.sol` — ETH branch of `_bulkRemoveValidator`, registration EB bump
- `contracts/libraries/ClusterLib.sol` — `getVUnits`, `updateBalanceWithEB`, `isLiquidatableWithEB`

### Attack path (actionable)

1. Cluster owner has high explicit EB (oracle / `updateClusterBalance`).
2. `bulkRemoveValidator` all keys → `validatorCount=0`, `vUnits=0`.
3. `bulkRegisterValidator` new/same keys with deposit.
4. Until someone applies a fresh EB proof: pay **baseline** burn while true stake may still be max-EB.
5. Optional: enjoy softer liquidation threshold on the same low vUnits.
6. Repeat after each oracle restore if ops cost is acceptable.

### Worst case numbers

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

**Not claimed:** Direct theft of user principal; Critical insolvency.

---

## 5. Recommended fix (actionable)

1. On empty remove: retain `lastKnownEBPerValidator` (or keep non-zero floor until oracle update).
2. On re-register after empty: seed `vUnits = lastKnown × newCount` until proof.
3. Or: require `updateClusterBalance` before first register after explicit EB wipe.
4. Keep burn and liquidatable on the same vUnits source (already true — fix the source).

---

## 6. Proof of Concept

```bash
npm install
npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

**Expected:** 5 passing — empty clears EB; re-register stays implicit; undercharge vs preserved EB; **MAX_EB ~64×**; softer liq threshold.

**Private PoC gist:** `docs/audit/immunefi/poc-gists/sec-ssv-03/` (+ gist URL).

PoC uses **production** `updateClusterBalance` (not mock-only vUnits) so deviation accounting matches production remove.

---

## 7. References

- KI: `proof/known-issues/SEC-SSV-03.yaml`
- Confidence: `docs/audit/med-high-confidence.md`
- Manual notes: `docs/audit/manual-hunt-notes.md`
