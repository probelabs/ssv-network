# Incomplete #614 residual — SSV partial remove leaves sticky EB (SSV Network)

**Secret PoC pack for Immunefi.**

---

## TL;DR

PR **#614** / mainnet Clusters+Validators hotfix fixed the **empty-cluster** sticky effective-balance case (`validatorCount == 0`).

It does **not** scale sticky EB when only **some** validators are removed. After a partial remove, `migrateClusterToETH` still injects overstated deviation into each live operator and the DAO. Operators can withdraw **excess** ETH from the **shared** network proxy.

| | Empty path (already fixed) | **This residual** |
|--|---------------------------|-------------------|
| After remove | `validatorCount == 0` | **`validatorCount ≥ 1` remaining** |
| Live mainnet modules | Fixed | **Still present** |
| Severity | High (acknowledged; prior knowledge) | **Medium** |

This is **not** a re-submission of the closed empty sticky finding.

---

## Severity

**Medium** — fee overcharge / theft of unclaimed yield (operator earnings from shared float).  
Not Critical. Not the empty-path High.

**Asset:** [SSV Network proxy `0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1`](https://etherscan.io/address/0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1)

---

## How to run

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0
npm ci

mkdir -p test/integration/audit
cp sec-ssv-05-sticky-eb-phantom-vunits.test.ts test/integration/audit/
cp sec-ssv-05-partial-live-hotfix-bytecode.test.ts test/integration/audit/

NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts
```

### Expected

**Suite A** (`sec-ssv-05-sticky-eb-phantom-vunits.test.ts`) — all tests green, including:

- Partial remove leaves sticky vUnits; migrate overstates operator/DAO deviation  
- **Control:** after partial remove, rescaling sticky to honest EB restores honest deviation only  
- **Control:** zero sticky at migrate injects no operator deviation  
- Multi-operator committee each receives the same overstated deviation  
- **End-to-end:** pre-v2 → upgrade → real oracle root → partial remove → migrate → production `withdrawAllOperatorEarnings`

**Suite B** (`sec-ssv-05-partial-live-hotfix-bytecode.test.ts`) — **3 passing**:

- Empty path on **live hotfix bytecode**: operator earnings stay **0** (confirms fix)  
- Partial path on **same live bytecode**: still ~**2×** overcharge + withdraw  
- Max-EB partial geometry: overcharge ratio **2.0×** vs honest

Live modules used in Suite B:  
Clusters `0x3611D36A7C052211D6f3B1a39326ad38A02832B4` · Validators `0x9122Fded65Ed6b562243efDC9E55ff0bEF5E7499`  
(runtime codehash matches mainnet hotfix attestation)

---

## Mainnet population

On-chain scan (events + `getClusterAssetType`): **11** unmigrated **VERSION_SSV** clusters with last-event `validatorCount ≥ 2` (11/11 confirmed SSV). Multi-validator legacy clusters still exist.

---

## Economics (conservative)

Default operator ETH fee, 4 operators, ~7 days:

| Geometry | Approx committee excess |
|----------|-------------------------|
| 2 validators @ 64 ETH, leave 1 | ~0.0007 ETH |
| 2 validators @ MAX_EB 2048, leave 1 | ~0.023 ETH |

Structural overcharge is **2×–N×** on effective units; absolute amounts at default fees are modest — hence **Medium**, not High.

---

## Files

| File | Use |
|------|-----|
| `README.md` | This overview |
| `DESCRIPTION.md` | Full write-up (paste into Immunefi description) |
| `POC.md` | PoC steps (paste into Immunefi PoC field) |
| `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` | Suite A |
| `sec-ssv-05-partial-live-hotfix-bytecode.test.ts` | Suite B |

---

## Suggested fix

On SSV partial remove: scale or floor sticky `clusterEB.vUnits` with remaining validator count (or require consistent vUnits on migrate).

---

## Program

https://immunefi.com/bug-bounty/ssvnetwork/scope/
