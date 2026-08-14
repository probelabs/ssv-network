# Role: attack-composition-audit

**Date:** 2026-07-21  
**Repo:** ssv-network (v2.0.0 / ssv-staking)  
**Stance:** Facts only. U-only vs T tracks kept separate. Prefer composition trees that reach Immunefi Med+ without admin keys.  
**Existing KIs (do not re-file as new):** SEC-SSV-01, SEC-SSV-02, SEC-SSV-03, SEC-SSV-04, SEC-SSV-05  

## Verdict

**Eligible U count:** 1 High (SEC-SSV-05) + 2 Medium (SEC-SSV-01, SEC-SSV-03) + 2 Low (SEC-SSV-02, SEC-SSV-04).  
**New independent Med+ from multi-step composition:** **0**.  
Amplification of SEC-SSV-05 via fee-execute / empty-cSSV is rate/distribution only — same root causes, tracked under existing KIs + vector campaign notes.

This is **not** a green “fully verified” claim: composition is source + Hardhat reproducer backed for the three Med+ KIs; no long public-only fuzz and no live-mainnet pending-map enumeration in this pass.

---

## 1. Public capability lattice

| Capability | Who | Entry |
|---|---|---|
| `registerOperator` | Anyone | Permissionless (fee within min/max) |
| Whitelist self / private ops | Operator owner | `SSVOperatorsWhitelist` |
| Own SSV/ETH cluster | Cluster owner | `registerValidator` / migrate |
| `updateClusterBalance` | Anyone with Merkle proof | Latest root leaf |
| Empty / partial remove | Cluster owner | `bulkRemoveValidator` |
| `migrateClusterToETH` | Cluster owner (SSV version) | Payable; `vc==0` accepts `msg.value:0` |
| Fee declare / execute | Operator owner | Windows from DAO periods |
| Operator / network earnings withdraw | Op owner / staker | Shared proxy ETH |
| Stake / claim | Anyone with SSV | Empty supply → SEC-SSV-02 |

**U-track:** attacker may be **both** operator owner and cluster owner (Scenario A).  
**T-track:** owner/oracle/module upgrade → see `docs/audit/role-trust-collapse-audit.md`.

---

## 2. Attack trees (value-bearing)

### Tree A — SEC-SSV-05 sticky EB → phantom vUnits → shared-pool drain (**U-High**)

```
registerOperator×N (self) → SSV cluster on self-ops → EB snapshot high
  → bulkRemove all (VERSION_SSV leaves clusterEB.vUnits sticky)
  → migrateClusterToETH{value:0}  // vc==0 not liquidatable
  → daoTotalEthVUnits += full sticky; operatorEthVUnits[op] += sticky
  → mine → withdrawAllOperatorEarnings  // drains shared proxy ETH
```

| Field | Value |
|---|---|
| Required capabilities | Public operator register + cluster owner (self) |
| Max economic delta | Phantom claimables scale with sticky EB (≤ N×2048 ETH vUnits) × fees × blocks until self-liq |
| Second-order | Shared-pool insolvency → `ETHTransferFailed` for honest claimants |
| Duration | Permanent until attacker self-liquidates; no third-party liq at `vc==0` |
| Mitigations present | ETH empty path **does** clear EB (not on SSV); absolute fee caps; packing |
| Classification | **U-High** (filed) |
| Evidence | `test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts` (incl. confidence drain) |
| Vector | `V-SSV-SHARED-POOL-COMPOSITION`, `V-SSV-sticky-eb-empty`, `V-SSV-attacker-capability-compose` |
| Obligation | `shared_pool_liability_fully_backed`, `sticky_state_cleared_on_empty_transition`, `attacker_capability_composition_reviewed` |

### Tree B — SEC-SSV-03 ETH empty EB reset → fee undercharge (**U-Med**)

```
ETH cluster + explicit high EB → empty remove (zeros vUnits)
  → re-register (implicit 32 ETH/val) → fees + isLiquidatable use low getVUnits
  until oracle updateClusterBalance restores
```

| Field | Value |
|---|---|
| Max delta | ~64× undercharge (2048/32) per validator during oracle lag |
| Losers | Operators + network fee (theft of service), not free principal mint |
| Classification | **U-Med** (filed; Quantstamp SSV-4 class) |
| Evidence | `test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts` |
| Vector | `V-SSV-sticky-eb-empty`, `V-SSV-SHARED-POOL-COMPOSITION` |

### Tree C — SEC-SSV-01 upgrade fee execute gap (**U-Med conditional**)

```
OperatorFeeChangeRequest with beginTime > UPGRADE_TIMESTAMP
  → executeOperatorFee skips FeeExceedsIncreaseLimit
  → ethFee jumps within [min,max] (worst: min→max ~43k×)
  → cluster burn spike → liquidation pressure
```

| Field | Value |
|---|---|
| Live impact | Conditional on pending map / open windows |
| Classification | **U-Med** code defect; live residual may be Low if map empty |
| Evidence | `test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts` |
| Vector | `V-0PS1-semi-trusted-fee-bounds`, composition note on `V-SSV-SHARED-POOL-COMPOSITION` |

### Tree D — SEC-SSV-02 empty cSSV orphan (**U-Low**)

```
cSSV totalSupply==0 → _syncFees advances stakingEthPoolBalance without accEthPerShare
  → later stakers miss empty-window network fees
```

| Classification | **U-Low** yield orphan (not principal theft) |
| Vector | `V-STK-REWARD-INDEX` |

### Tree E — SEC-SSV-04 liquidate without latest EB (**U-Low**)

Stale-low EB delays forced liquidation. Not a free theft path. Filed Low.

---

## 3. Multi-KI composition (amplification — no new IDs)

| Composition | Effect | New Med+? |
|---|---|---|
| **05 + 01** | After phantom units, operator can (with pending request / gradual declares) raise ethFee toward max → **faster** phantom accrual and shared-pool drain | **No** — rate amp of 05; fee gap is already 01 |
| **05 + 02** | Phantom `daoTotalEthVUnits` inflate network fee into pool watermark; empty cSSV orphans staker share; operator withdraw path still primary cash-out | **No** — distribution/orphan already 02 |
| **05 + 03** | Opposite EB empty semantics (SSV sticky vs ETH clear); no single tree needs both | **No** |
| **05 + 04** | `vc==0` not liquidatable; stale EB liquidate irrelevant to empty phantom cluster | **No** |
| **01 + 03** | Fee spike on some ops + undercharge on reset clusters — orthogonal grief modes | **No** new root |
| **03 + 02** | Undercharge during lag + empty stake orphan | **No** |

Campaign close notes on `V-SSV-SHARED-POOL-COMPOSITION` and `V-STK-REWARD-INDEX` record the above (2026-07-21 composition pass).

---

## 4. Dead paths / near-misses

| Path | Why dead / below bar |
|---|---|
| Unprivileged forge EB root | Needs oracle quorum + Merkle double-hash leaf |
| Reentrancy double-pay on withdraw/claim | `nonReentrant` + CEI on value paths |
| cSSV share-price inflation | 1:1 receipt mint/burn; rewards via accumulator |
| Pure ETH-native sticky empty | ETH path zeros EB on empty (SEC-SSV-03 direction) |
| Third-party liquidate empty sticky cluster | `isLiquidatableWithEB` false at `vc==0` (attacker advantage for 05, not a separate bug) |

---

## 5. Obligation sweep (composition-relevant)

| Obligation | Disposition |
|---|---|
| `attacker_capability_composition_reviewed` | Evidenced: Trees A–C + capability lattice; vectors closed |
| `shared_pool_liability_fully_backed` | **Broken** under SEC-SSV-05; KI + reproducer |
| `sticky_state_cleared_on_empty_transition` | **Broken** dual: 03 clears (undercharge), 05 fails to clear on SSV |
| `protocol_accounting_invariants_preserved` | Broken by 05; holds pure-ETH modulo known residuals |
| `eth_value_handled` / `erc20_value_conserved` | Value paths reviewed; 05 is accounting mint of claim rights without collateral |
| `deadline_semantics_match_economic_settlement` | Fee declare/execute windows; SEC-SSV-01 incomplete legacy guard |
| `dual_path_guards_equivalent` | SSV vs ETH remove EB handling **not** equivalent (root of 03/05 dual) |
| `derivative_mint_requires_backing` | cSSV 1:1 OK; phantom vUnits are the non-backed “derivative” of claim accrual |
| `empty` / reward schedule | SEC-SSV-02 |
| `upgrade_version_state_managed` | SEC-SSV-01 fee request generation gap |

---

## 6. Confidence dial & gap inventory

| Surface | Confidence |
|---|---|
| Reviewed source under U-only model (Trees A–C) | **High** — mechanism 100% + Hardhat |
| Live deployed pending fee map (01) | **Unknown this pass** — needs RPC enumeration |
| Live unmigrated sticky-EB SSV population (05) | **Not measured** this pass |
| Compromised owner/oracle (T) | Separate track — trust-collapse doc |
| Post-reviewed-commit delta | Not a continuous-audit campaign |

**Forbidden language avoided:** not “fully covered,” not “Proof-certified secure,” not “mainnet safe,” not “safe under compromised ops roles.”

**Eligible count statement:** 1 High + 2 Medium + 2 Low tracked KIs; **0 new** from composition pass.

---

## 7. Evidence refresh (this engagement)

```bash
proof evidence refresh proof/evidence/sec-ssv-0{1,3,5}-reproducer.yaml
# 2026-07-21: all three re-stamped; hardhat 5+5+4 tests green (Node ≥22)
```

---

## 8. Exit checks

```bash
proof audit --check obligation_evidence_complete,code_signal_obligations_reviewed,known_issue_complete,disclosure_safe,residual_kill_hygiene,unresearched_p0_vectors,vector_campaign_hygiene,known_issue_template_transfer,high_severity_obligation_without_vector
```

Hand confirmation: no privileged-only path reported as U-High; T-High not collapsed into U-High; no unmeasured code signal shipped as evidence.
