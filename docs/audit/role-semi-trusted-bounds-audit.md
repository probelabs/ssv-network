# Role: semi-trusted-bounds-audit

**Date:** 2026-07-21  
**Scope:** Operator fee min/max/increase, declare/execute windows, DAO parameter bounds, false-safety (config vs bytecode)  
**Semi-trusted roles:** Operator owner (permissionless register but fee-bounded); DAO/owner is **fully trusted** for governance knobs (bounds still catalogued)  
**Existing KI:** SEC-SSV-01 (execute skips increase-limit on legacy/straddling requests)

## Verdict

**No new Med+.** Coded fee bounds hold on declare and (partially) execute.  
**False-safety:** no silent bypass of advertised min/max/increase caps on the normal declare path.  
**Unbounded-by-design knobs:** declare/execute periods and unstake cooldown accept `0` with no upper bound — explicit **trusted-owner** governance risk, not unprivileged product bug.  
Vectors: `V-0PS1-semi-trusted-fee-bounds` (closed-null), `V-DA01-silent-false-safety` (closed-null).

---

## 1. Operator fee bounds matrix

| Control | Where enforced | Declare | Execute | Reduce |
|---|---|---|---|---|
| `minimumOperatorEthFee` | `SSVOperators` + DAO set range | `FeeTooLow` if fee≠0 and &lt; min | Re-check min | Re-check min |
| `operatorMaxFee` | pack + compare | `FeeTooHigh` | Re-check max | N/A (only lower) |
| `operatorMaxFeeIncrease` (BPS) | declare only | `FeeExceedsIncreaseLimit` | **NOT re-checked** → **SEC-SSV-01** | N/A |
| `SameFeeChangeNotAllowed` | declare | yes | n/a | n/a |
| `FeeIncreaseNotAllowed` (0→nonzero from zero SSV+ETH) | declare | yes | n/a | n/a |
| Snapshot before fee write | `OperatorLib.updateSnapshotSt` | n/a | yes on execute | yes on reduce |
| Owner gate | `checkOwner()` | yes | yes | yes |
| `UPGRADE_TIMESTAMP` legacy guard | execute | n/a | `beginTime <= UPGRADE` reverts | n/a |
| Declare window | `declarePeriod` + `executePeriod` | stores `[now+declare, now+declare+execute]` | must be in window | n/a |

### Source anchors

```110:177:contracts/modules/SSVOperators.sol
// declare: min/max/increase/same-fee
// execute: min/max + UPGRADE_TIMESTAMP; no FeeExceedsIncreaseLimit
```

```74:96:contracts/modules/SSVDAO.sol
// updateOperatorFeeIncreaseLimit: percentage > BPS reverts
// updateDeclare/ExecuteOperatorFeePeriod: no min/max
```

```144:166:contracts/modules/SSVDAO.sol
// updateMaximumOperatorFee / updateMinimumOperatorEthFee: range consistency
```

---

## 2. DAO / governance parameter bounds

| Parameter | Setter (proxy `onlyOwner`) | Coded bound | False-safety? |
|---|---|---|---|
| `ethNetworkFee` | `updateNetworkFee` | Pack precision; **no economic max** | Unbounded-by-design (owner trust) |
| `operatorMaxFeeIncrease` | `updateOperatorFeeIncreaseLimit` | `≤ BPS_DENOMINATOR` | **Enforced** |
| `declareOperatorFeePeriod` | `updateDeclareOperatorFeePeriod` | **none** (0 allowed) | Trusted-owner gap |
| `executeOperatorFeePeriod` | `updateExecuteOperatorFeePeriod` | **none** (0 allowed) | Trusted-owner gap |
| `minimumBlocksBeforeLiquidation` | `updateLiquidationThresholdPeriod` | `≥ 21_480` | **Enforced** |
| `minimumLiquidationCollateral` | pack | precision | Owner can set near-zero (pack floor) |
| `operatorMaxFee` / `minimumOperatorEthFee` | pair setters | min ≤ max | **Enforced** |
| `quorumBps` | `updateQuorumBps` | `(0, BPS]` | **Enforced** |
| `cooldownDuration` | `updateUnstakeCooldownDuration` | **none** (0 allowed) | Trusted-owner gap |
| `minBlocksBetweenUpdates` | owner | 0 allowed (mainnet may be 0) | Documented |

---

## 3. False-safety board (CLOSED-NULL valid)

| Advertised protection | Actual enforcement | Status |
|---|---|---|
| Fee increase limit per declare step | On `declareOperatorFee` only | **OK** for declare; **gap on execute** = SEC-SSV-01 (KI, not silent UI lie) |
| Absolute min/max operator ETH fee | Declare + execute + register | **OK** |
| Liquidation threshold minimum blocks | `MINIMAL_LIQUIDATION_THRESHOLD` | **OK** |
| Quorum in (0, 100%] | `InvalidQuorum` | **OK** |
| “Timelock” on fee changes | Periods can be set to 0 by owner | **Not false-safety of operator path** — owner can disable wait intentionally |
| Increase limit “always ≤ X%” | Owner may set increase to 100% BPS | Coded max = full double per step; not a silent under-delivery of a lower advertised default |

**P0 vectors:** `unresearched` list empty for this class; campaigns closed-null with notes.

---

## 4. Semi-trusted vs unprivileged

| Actor | Trust assumption | Bound residual |
|---|---|---|
| Operator owner | Semi-trusted market participant | Must stay in fee band; SEC-SSV-01 weakens increase path under upgrade windows |
| Cluster owner | Unprivileged user of ops | Cannot set op fee; can pick ops / migrate (SEC-SSV-05) |
| DAO owner | Fully trusted governance | Can zero periods, set max fee, replace oracles, upgrade modules |
| Oracle | Semi-trusted committee | Quorum-weighted; mono block; cannot alone if quorum &gt; 1/N |

---

## 5. Obligation mapping

| Obligation | Result |
|---|---|
| `semi_trusted_bound_enforced` | Holds for min/max on live declare/execute; increase on execute incomplete → KI |
| `parameter_boundary_safe` | Mixed: fee increase / liq threshold / quorum OK; periods/cooldown/network fee unbounded-by-design |
| `governance_parameter_bounds_reviewed` | Documented table above |
| `access_control_state_mutation` | Proxy `onlyOwner` for DAO setters; modules assume pre-auth |
| `silent_false_safety_reviewed` | CLOSED-NULL for coded caps; trusted-owner zero-period documented |
| `accrual_snapshot_before_state_update_reviewed` | execute/reduce snapshot before ethFee write |

---

## 6. Exit checks

```bash
proof audit --check known_issue_complete,code_signal_deadline_cast_unreviewed,approved_guarantee_ki_conflict,unresearched_p0_vectors,vector_campaign_hygiene,obligation_evidence_complete,high_severity_obligation_without_vector
```

Hand confirmation: no new KI; SEC-SSV-01 remains the only fee-bound product defect; unbounded periods are trust-model notes not silent false-safety of operator increase caps.
