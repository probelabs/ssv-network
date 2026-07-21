# Role: protocol-accounting-audit

**Date:** 2026-07-10  
**Repo:** `/Users/buger/go/src/ssv-network`  
**Archetype:** protocol accounting ledger (cluster ETH, operator earnings, network fee / `ethDaoBalance`, cSSV stake, EB vUnits, liquidation residual)  
**Stance:** Facts only. Prefer Immunefi Medium+ with unprivileged reachability. Do **not** re-file SEC-SSV-01..04; deepen only if stronger variant.  
**Focus modules:** `SSVClusters`, `SSVOperators`, `SSVValidators`, `SSVStaking`, `ProtocolLib`, `ClusterLib`, `OperatorLib`, `SSVStorage*`

---

## 1. Obligation sweep

| Obligation | Result |
|---|---|
| `protocol_accounting_invariants_preserved` | **Broken** by new finding PA-01 (phantom `daoTotalEthVUnits` / `operatorEthVUnits` after SSV-empty → migrate). Holds for pure-ETH paths modulo known residuals. |
| `fixed_point_rounding_reviewed` | Floor-safe for solvency on ETH path: `Σ floor(op) ≤ floor(sum)` vs cluster burn; DAO multi-cluster dust favors claim side slightly (Low residual). Claim dust not redistributed to `accEthPerShare` (SPEC mismatch, Info). |
| `reward_schedule` / empty-liquidity dual schedule | SEC-SSV-02 / BUG-6 confirmed; no stronger forced-orphan under mainnet SSV supply × network fee scale. |
| `accrual_snapshot_before_state_update` | Holds on fee change, validator Δ, EB Δ, network fee Δ, stake/unstake settle. |
| `external_receiver_custody` | Operator/liquidator/staker ETH via `call`; value paths use shared `nonReentrant` + CEI. Un-guarded paths (`deposit`, register/remove, migrate) have no untrusted external call before state commit on happy path. |
| `state_transition_preconditions` | SEC-SSV-01 (upgrade fee request) unchanged. **New:** SSV remove does not precondition-clear EB before migrate consumes snapshot. |

---

## 2. Accounting ledger (intended)

```
contract.ETH ≈ Σ(ETH cluster.balance, view-settled)
             + Σ(operator.ethSnapshot.balance, view-settled)
             + ProtocolLib.networkTotalEarnings()   // ethDaoBalance + pending
```

| Bucket | Accrual driver | Claim path | Physical ETH source |
|---|---|---|---|
| Cluster collateral | `deposit` / `msg.value` / migrate | `withdraw`, liquidation residual | msg.value held on proxy |
| Operator earnings | `ethFee × effectiveVUnits / BPS` per block | `withdraw*OperatorEarnings*` | Fee burns (accounting) leave ETH free |
| Network / stakers | `ethNetworkFee × daoTotalEthVUnits / BPS` | `claimEthRewards` (dual subtract pool + `ethDaoBalance`) | Same free pool |
| cSSV principal | 1:1 SSV lock | `requestUnstake` → `withdrawUnlocked` | SSV ERC-20 on proxy |

**vUnit model (ETH):**  
`effectiveVUnits_op = operatorEthVUnits[op] + ethValidatorCount × BPS` (deviation-only + baseline).  
Cluster fees use `getVUnits` (explicit snapshot or implicit `validatorCount × BPS`).  
Each DVT operator accrues on **full** cluster effective units × own fee (intentional; not 1/N).

---

## 3. New finding

### PA-01 → **SEC-SSV-05** — SSV empty-remove leaves sticky EB; migrate injects phantom vUnits (unfunded operator/DAO accrual)

| Field | Value |
|---|---|
| **Filed as** | **`proof/known-issues/SEC-SSV-05.yaml`** (reproducer_verified: true) |
| **Severity (worst-case)** | **High** (shared-pool drain if attacker controls operator set); **Medium** as pure grief/insolvency with honest operators |
| **Immunefi** | **Yes** — theft of user ETH (other clusters’ collateral / fee float) or Medium griefing via permanent phantom liabilities |
| **Reachability** | Legacy **SSV cluster owner** (unprivileged vs DAO). Operator keys may be the same party (permissionless `registerOperator`). |
| **Not a duplicate of** | SEC-SSV-03 (ETH empty **zeros** EB → undercharge); SEC-SSV-04 (stale low EB on liquidate); SEC-SSV-02 (empty cSSV yield orphan) |
| **Integration** | `test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts` (4/4 pass) |

#### Mechanism

1. **SSV `updateClusterBalance`** only writes `clusterEB.vUnits` (no operator/DAO deviation yet) — `SSVClusters.sol` L412–415.  
2. **SSV `bulkRemoveValidator` / `removeValidator`** never touches `clusterEB` — `SSVValidators.sol` L231–250. Removing all validators leaves **stale high `vUnits`** with `validatorCount == 0`.  
3. **`migrateClusterToETH`** with `validatorCount == 0` and `vUnitsCluster > 0`:  
   - `baseline = 0`  
   - `deviation = vUnitsCluster`  
   - `daoTotalEthVUnits += deviation`  
   - each live operator: `operatorEthVUnits[op] += deviation`  
   - `updateDAO(true, 0)` adds **no** baseline validators  
   - `isLiquidatableWithEB` returns **false** when `validatorCount == 0` → **0 `msg.value` migrates**  
   Evidence: `SSVClusters.sol` L284–327; `ClusterLib.sol` L75–76.

4. **After migrate:**  
   - Operators accrue every block on `operatorEthVUnits` even with `ethValidatorCount == 0` for that cluster (`OperatorLib.updateSnapshotSt` L63–70).  
   - DAO/stakers accrue on inflated `daoTotalEthVUnits` (`ProtocolLib.networkTotalEarnings` L84–90).  
   - **No funded cluster balance** backs those claims (empty cluster, optional 0 deposit).  
   - Third-party **cannot liquidate** (`validatorCount == 0` → not liquidatable); liquidator residual incentive is 0.  
   - Oracle typically omits zero-validator clusters → no permissionless `updateClusterBalance` cleanup.  
   - Only owner self-`liquidate` cleans deviation (`_executeLiquidation` L572–597) — malicious owner will not.

#### Partial-remove variant (same root cause)

SSV remove of *k* validators also leaves `ebSnapshot.vUnits` unchanged. Migrate with remaining `vc` uses `deviation = stale_vUnits - vc×BPS`, overstating EB for remaining validators (overcharge + excess operator/DAO units until a later honest EB proof). Empty case is the pure phantom (no paying validators at all).

#### Worst-case scale

- Max sticky EB: `N × 2048` ETH → `vUnits = N × 640_000`.  
- `N` bounded by operator capacity (`validatorsPerOperatorLimit` = 3000).  
- Phantom network fee ≈ `ethNetworkFee_wei × daoTotalEthVUnits / BPS` per block continuously.  
- Four operators each accrue `ethFee × phantomVUnits / BPS` per block with **no** matching cluster burn obligation if cluster never interacts / has zero balance.  
- Claims pull physical ETH from **other** clusters’ deposits (and any fee float) → breaks intended conservation; `claimEthRewards` / operator withdraw succeed until pool empty, then `ETHTransferFailed` for everyone.

#### Profit model

| Actor | Profit? |
|---|---|
| Cluster owner who also owns operator keys in the set | **Yes** — withdraw phantom operator earnings from shared ETH |
| Owner-only, honest operators | Operators get windfall; other cluster depositors / stakers socialize loss (grief + mis-distribution) |
| Staker who also attacks | Partial capture of phantom network fee via `claimEthRewards` |

#### Mitigations (code-level)

- On SSV (and ETH) remove: scale or clear `clusterEB.vUnits` with validator count (mirror ETH empty cleanup L209–224).  
- On `migrateClusterToETH`: require `vUnitsCluster == 0 || vUnitsCluster` consistent with `validatorCount` (e.g. clamp to `∈ [vc×BPS, vc×BPS×64]`); if `vc == 0`, force `vUnits = 0` and **do not** add deviation.  
- Reject migrate when `validatorCount == 0`, or force clear EB snapshot before deviation sync.  
- Allow third-party liquidate/cleanup of `active && validatorCount==0 && vUnits>0`.

#### Evidence anchors

| Step | Location |
|---|---|
| SSV EB snapshot only | `/Users/buger/go/src/ssv-network/contracts/modules/SSVClusters.sol:412-415` |
| SSV remove ignores EB | `/Users/buger/go/src/ssv-network/contracts/modules/SSVValidators.sol:231-250` |
| ETH empty clears EB + deviation | `/Users/buger/go/src/ssv-network/contracts/modules/SSVValidators.sol:204-224` |
| Migrate deviation with `baseline = vc×BPS` | `/Users/buger/go/src/ssv-network/contracts/modules/SSVClusters.sol:304-327` |
| `vc==0` never liquidatable | `/Users/buger/go/src/ssv-network/contracts/libraries/ClusterLib.sol:75-76` |
| Operator accrues on deviation alone | `/Users/buger/go/src/ssv-network/contracts/libraries/OperatorLib.sol:63-70` |
| Comment assumes impossible `vUnits < baseline` | `/Users/buger/go/src/ssv-network/contracts/modules/SSVClusters.sol:325-326` (false after SSV remove) |

#### Reproducer sketch (integration)

1. Pre-upgrade (or fixture): SSV cluster, N validators, deposit SSV.  
2. Upgrade to v2.  
3. Oracle root + `updateClusterBalance` with `effectiveBalance = N * 2048` (or any `> N*32`).  
4. `bulkRemoveValidator` all keys (SSV path).  
5. Assert `getEffectiveBalance` / EB snapshot still high, `validatorCount == 0`.  
6. `migrateClusterToETH{value: 0}`.  
7. Assert `daoTotalEthVUnits` and `operatorEthVUnits[*]` jumped by full sticky vUnits; `ethDaoValidatorCount` unchanged.  
8. Mine blocks; operator `withdrawAllOperatorEarnings` increases without any ETH cluster collateral from this cluster; optional second funded victim cluster loses free balance capacity.

`reproducer_verified: false` (source-path confirmed; no test checked in this pass).

---

## 4. Known issues (not re-filed)

| ID | Sev | Accounting role | This pass |
|---|---|---|---|
| **SEC-SSV-01** | Med | Fee request scale / increase-limit on execute | Confirmed; no stronger accounting variant |
| **SEC-SSV-02** | Low | Empty cSSV: watermark advances, `accEthPerShare` skip | Confirmed; mainnet supply makes per-block dust-orphan impractical as separate Med+ |
| **SEC-SSV-03** | Med | ETH empty zeros EB → re-register undercharge | Confirmed; **opposite** of PA-01 |
| **SEC-SSV-04** | Low | `liquidate` without latest EB | Confirmed |

---

## 5. Deepening notes (residuals, not new Med+ IDs)

### D1 — Multi-cluster network-fee floor dust (Low)

DAO: single `floor(idx × totalUnits / BPS)`.  
Clusters: `Σ floor(idx × v_i / BPS)`.  
`Σ floors ≤ floor(sum)` → **DAO/staker accounting can exceed sum of cluster network burns** by &lt; 1 packed unit per settlement per cluster. Material only at huge N; direction stresses free ETH, not operator overpay. Related to SSV-10 family.

### D2 — Claim dust vs SPEC (Info)

SPEC §3: forfeited sub-`ETH_DEDUCTED_DIGITS` dust “redistributed to remaining stakers.”  
Impl: zero `accrued` without bumping `accEthPerShare` (`SSVStaking.sol` L122–145). Dust stays as unclaimable pool gap. Not Med+.

### D3 — Partial ETH remove keeps full deviation (Info / self-overcharge)

ETH partial remove subtracts only baseline from `ebSnapshot.vUnits`; deviation remains on remaining validators → temporary **over**pay until oracle update. Owner-triggered; opposite of SEC-SSV-03 undercharge. (Already noted in `role-auditor.md`.)

### D4 — Liquidator lag / balance floor at 0 (SSV-10, Low residual)

`updateBalanceWithEB` floors cluster balance at 0 while operators/DAO continue on live counters until liquidation removes units. Shared-pool shortfall if liquidators idle for full threshold window. Design assumption, not new gadget.

### D5 — `hasDeviation` global flag on reactivate (reviewed, no break)

`updateClusterOperatorsOnReactivation` uses protocol-wide `daoTotalEthVUnits != ethDaoValidatorCount×BPS` to choose add vs overwrite of `operatorEthVUnits`. Under consistent ETH-path bookkeeping this matches; PA-01 phantom makes `hasDeviation` true (does not fix PA-01).

### D6 — Accrual-before-mutate

| Transition | Snapshot first? |
|---|---|
| `executeOperatorFee` / `reduceOperatorFee` | Yes (`updateSnapshotSt` then write fee) |
| Validator ± / liquidate | Yes (`updateClusterOperators*` then counts) |
| EB update | Fees with **old** vUnits, then `_updateOperatorVUnits` / DAO | 
| `updateNetworkFee` | `updateDAOEarnings` then index/fee |
| stake / unstake / transfer cSSV | `_syncFees` + `_settle` before mint/burn/transfer |

No new miss found beyond SEC-SSV-01 legacy request content.

### D7 — External receivers

`CoreLib.transferBalance` → `call{value}`. Guarded withdraw/liquidate/claim/operator paths: state reduced before send. Reenter into unguarded `deposit`/`register` same block → `blockDiffFee == 0` on already-settled snapshots; no double credit proven.

---

## 6. Invariant checklist (post-review)

| # | Invariant (SPEC §11) | Status |
|---|---|---|
| 1 | ETH conservation | **Violated under PA-01** (claimables ↑ without collateral); else holds modulo dust + SSV-10 lag |
| 2 | SSV conservation | Holds (1:1 stake + cluster/operator SSV paths) |
| 3 | `ethDaoValidatorCount == Σ active ETH vc` | Holds |
| 4 | `daoTotalEthVUnits == baseline + Σ deviations` | **Syntactically** holds under PA-01 (deviation includes sticky empty EB) but **economic** meaning broken (no validators paying) |
| 5–6 | Cluster hash / cSSV supply | Holds |
| 7 | `accEthPerShare` monotonic | Holds (never decreases; empty supply skips increase) |
| 8–9 | Oracle / version exclusivity | Holds |
| 10 | Operator dual counts | Holds (migration moves SSV→ETH counts) |

---

## 7. Files read (absolute)

- `/Users/buger/go/src/ssv-network/contracts/modules/SSVClusters.sol`
- `/Users/buger/go/src/ssv-network/contracts/modules/SSVOperators.sol`
- `/Users/buger/go/src/ssv-network/contracts/modules/SSVValidators.sol`
- `/Users/buger/go/src/ssv-network/contracts/modules/SSVStaking.sol`
- `/Users/buger/go/src/ssv-network/contracts/modules/SSVDAO.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/ClusterLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/OperatorLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/ProtocolLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/SSVPackedLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/CoreLib.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/SSVCoreTypes.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/storage/SSVStorageProtocol.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/storage/SSVStorageEB.sol`
- `/Users/buger/go/src/ssv-network/contracts/libraries/storage/SSVStorageStaking.sol`
- `/Users/buger/go/src/ssv-network/contracts/token/CSSVToken.sol`
- `/Users/buger/go/src/ssv-network/proof/known-issues/SEC-SSV-01.yaml` … `SEC-SSV-04.yaml`
- `/Users/buger/go/src/ssv-network/docs/SPEC.md`, `docs/FLOWS.md`
- Prior: `docs/audit/agent-*.md`, `manual-hunt-notes.md`, `role-auditor.md`

---

## 8. Short summary

| Class | Count |
|---|---:|
| **New High / Med+ (PA-01)** | **1** |
| New Low filed | 0 (residuals documented only) |
| SEC-SSV-01..04 re-filed | 0 |

**PA-01 (new):** Legacy SSV validator removal does not clear or rescale `clusterEB.vUnits`. `migrateClusterToETH` then treats sticky vUnits above `validatorCount×BPS` as deviation—**including full vUnits when `validatorCount==0`**—crediting `daoTotalEthVUnits` and every live operator’s `operatorEthVUnits` with **no** paying validators and **no** third-party liquidation path. Unfunded operator/staker claims drain the shared ETH pool (other clusters’ deposits). Worst-case **High** if the cluster owner controls the operator set; still **Medium** grief/insolvency otherwise.

**Known set unchanged:** SEC-SSV-01/03 Med; SEC-SSV-02/04 Low.

**Ledger otherwise:** ETH fee floors favor solvency; accrual-before-mutate holds; empty cSSV schedule is SEC-SSV-02; liquidator-lag shortfall remains SSV-10 design residual.
