# Role: trust-collapse-audit

**Date:** 2026-07-21  
**Scope:** Privileged / hot operational roles as a **T-High architecture track** — separate from unprivileged U-High (SEC-SSV-05).  
**Stance:** Facts only. Do **not** inflate pure DAO rug into a bounty “bug.” Do **not** report privileged-only paths as U-High.  
**Bounty scope note:** Immunefi-style programs typically treat owner/governance compromise as **out of scope** or informational centralization; this doc records blast radius for architecture and residual honesty.

## Verdict

**No new KnownIssue.** Owner and multi-oracle compromise are **designed authority**, not product defects.  
**T-High residual:** full principal/accounting control via upgrade + module swap + oracle set replacement + fee params — document blast radius; ship as architecture debt / ops control, not unprivileged Med+.  
**Live role custody:** `live-unknown` this pass (no Safe threshold / oracle holder / RPC-confirmed role map).

---

## 1. Privileged roles (custody assumptions)

| Role | Key surface | Custody model (intended) | Hot? |
|---|---|---|---|
| **Proxy owner** | Ownable2Step on `SSVNetwork` | Multisig / governance (ops-confirm needed) | Often warm multi-sig |
| **Module admin** | `updateModule` onlyOwner | Same as owner | Same |
| **UUPS upgrader** | `_authorizeUpgrade` onlyOwner | Same | Same |
| **Oracle i ∈ {1..4}** | `commitRoot` if `oracleIdOf[msg.sender]≠0` | Equal-weight freeze of cSSV supply; quorumBps (e.g. 75%) | **Hot bots** typical |
| **Operator owner** | Fee / withdraw | Market participant (U for SEC-SSV-05 when self-cluster) | Hot EOAs common |
| **cSSV token** | `onCSSVTransfer` only from CSSV | Immutable address in staking | N/A |

---

## 2. Blast-radius matrix (one-tx / delayed window)

| Compromised role | One-tx principal | Yield / fee extract | Insolvency / accounting | Liveness | Monitoring |
|---|---|---|---|---|---|
| **Owner + upgrade** | **Full** — malicious impl, `delegatecall` modules, `rescueERC20` | Arbitrary | Rewrite all storage via new impl | Freeze / unfreeze | Upgrade events; Ownable2Step delay if used |
| **Owner params only** (no upgrade) | No direct ETH pull of cluster balances | Max network fee; min collateral → forced liq economics; fee periods → 0 | Fee / liquidation distortion | Unstake cooldown 0 or huge | Param events |
| **Owner oracle set** | Indirect via EB | Under/over charge fees; liq timing | Fake EB leaves → wrong vUnits | EB update DoS if quorum blocked | `OracleReplaced` |
| **≥ quorum oracles** | Indirect | Skew fees via high/low EB | Commit bad roots (valid shape) | Can stall if refuse to commit | `RootCommitted` / proposals |
| **Single oracle** (&lt; quorum) | None alone | None alone | Vote only | Partial | Votes |
| **Operator owner** | Own earnings only (honest path) | Self fee within bounds | SEC-SSV-05 if + self cluster sticky path (**U**, not T) | Self | Fee events |
| **Empty cSSV + owner** | — | SEC-SSV-02 orphan already | — | `commitRoot` reverts `ZeroCSSVSupply` until stake | — |

### Owner-gated functions (proxy)

From `contracts/SSVNetwork.sol` (representative):

- `_authorizeUpgrade`, `updateModule`, `rescueERC20`
- Network fee SSV/ETH, withdraw network SSV earnings
- Operator fee increase limit, declare/execute periods, min/max operator fees
- Liquidation threshold + collateral (SSV/ETH)
- `replaceOracle`, `updateQuorumBps`, `updateUnstakeCooldownDuration`, `updateMinBlocksBetweenUpdates`

Modules **do not** re-check `onlyOwner` (delegatecall trusts proxy pre-check).

### Oracle path facts

```171:223:contracts/modules/SSVDAO.sol
// commitRoot: oracle-only; mono blockNum; freeze equal-weight supply; quorum threshold
// ZeroCSSVSupply / InsufficientCSSVSupply hard-stop when no stake
```

Compromised **quorum** can commit arbitrary Merkle roots for future `updateClusterBalance` leaves. That is **T-High accounting distortion** (wrong EB → wrong fees/liquidation), not an unprivileged forge.

---

## 3. Ordinary vs privileged admission matrix

| Path | Ordinary user | Operator | Oracle | Owner |
|---|---|---|---|---|
| Register validator / deposit | ✓ (whitelist) | — | — | — |
| Withdraw own cluster | ✓ | — | — | — |
| Withdraw op earnings | — | ✓ owner | — | — |
| Declare/execute fee | — | ✓ owner + bounds | — | sets bounds/periods |
| `updateClusterBalance` | ✓ w/ proof | ✓ | produces root | can replace oracles |
| `commitRoot` | ✗ | ✗ | ✓ | sets oracle set / quorum |
| Upgrade / module | ✗ | ✗ | ✗ | ✓ |
| `rescueERC20` | ✗ | ✗ | ✗ | ✓ |

**Control not silently disabled:** owner can zero fee periods and set increase to BPS — explicit, event-emitting, not a hidden bypass of bytecode checks.

---

## 4. Replay of Mediums under hot-role compromise

| Prior finding | U severity | Under T (owner/oracle) | Report as |
|---|---|---|---|
| SEC-SSV-05 sticky migrate | **U-High** (self-ops) | Owner can also brick mitigation / upgrade-fix | Keep U-High; T is orthogonal |
| SEC-SSV-03 EB reset | U-Med | Oracle lag intentional or malicious delay amplifies window | Still U root; T extends duration |
| SEC-SSV-01 fee execute | U-Med | Owner sets periods=0 → instant fee path within caps | T makes windows worse |
| SEC-SSV-02 empty cSSV | U-Low | Owner cannot claim orphaned ETH as DAO ETH withdraw (no unprivileged path; no owner ETH network withdraw) | Design residual |
| SEC-SSV-04 liquidate EB | U-Low | Oracles can withhold high-EB roots | T grief |

**Rule applied:** no T-only path packaged as U-High.

---

## 5. Public distortion + privileged extract

| Public leg | Privileged extract leg | Track |
|---|---|---|
| Sticky empty SSV state | Self operator withdraw | **U** (SEC-SSV-05) |
| Anyone deposits ETH | Compromised owner upgrade drains | **T** (architecture) |
| Anyone triggers `_syncFees` | Empty supply orphan | **U-Low** (02) |
| Permissionless `updateClusterBalance` | Malicious root from quorum | **T** |

---

## 6. Blast-radius constraints present

| Control | Effect |
|---|---|
| Ownable2Step | Transfer delay if used correctly by ops |
| Fee min/max packing | Caps operator band even if owner raises increase |
| Liquidation min blocks 21480 | Floor on threshold param |
| Quorum BPS | Multi-oracle threshold |
| `nonReentrant` on value outs | Limits reenter after privilege call |
| No owner `withdrawNetworkETH` | Network ETH only to stakers via claim |

**Missing / weak for T:** no on-chain timelock for upgrades/params in-module; periods/cooldown unbounded; module swap immediate; equal-weight oracle freeze ignores actual stake distribution per oracle.

---

## 7. Obligation mapping (T classes)

| Obligation | Disposition |
|---|---|
| `governance_transition_lifecycle_reviewed` | Ownable2Step + reinitializer(3); no extra delay on param/oracle |
| `governance_parameter_bounds_reviewed` | Semi-trusted doc tables; unbounded periods noted |
| `emergency_stop_effectiveness_reviewed` | No global pause; owner can set extreme fees / upgrade as stop |
| `access_control_state_mutation` | Proxy gates hold for modules under delegatecall model |
| `control_not_silently_disabled` | Owner changes emit events; periods=0 is explicit |
| `oracle_bound_manipulation_reviewed` | Quorum + mono block + double-hash leaves; T if quorum bad |
| `proxy_upgrade_authorized` / `upgrade_version_state_managed` | onlyOwner UUPS; SEC-SSV-01 migration residual |
| `shared_pool_liability_fully_backed` | U break = SEC-SSV-05; T break = malicious upgrade |
| `attacker_capability_composition_reviewed` | U lattice in attack-composition doc; T lattice here |

---

## 8. Program-scope packaging language

| Finding shape | Correct label |
|---|---|
| SEC-SSV-05 Scenario A | **Unprivileged High** (bounty-eligible shape) |
| Owner upgrade rug | **T-Critical architecture / OOS** — not “High bug” |
| Quorum oracle collusion on EB | **T-High operational** — committee trust |
| Operator fee within max after declare | Semi-trusted market — expected |

**Eligible U count unchanged by this role:** High×1 + Med×2 + Low×2.  
**T track:** documented; **no new KI** (would mislabel design authority as defect).

---

## 9. Gap artifact (trust)

| Check | Status |
|---|---|
| Role holders / Safe threshold on mainnet | **live-unknown** |
| Oracle addresses + key custody | **live-unknown** |
| Fork of upgrade path against live proxy | Not run this pass |
| Residual ledger entry | Not filed — architecture note only (avoid residual-as-hidden-High) |

---

## 10. Exit checks

```bash
proof audit --check obligation_evidence_complete,code_signal_obligations_reviewed,known_issue_complete,disclosure_safe,residual_kill_hygiene,unresearched_p0_vectors,vector_campaign_hygiene,known_issue_template_transfer
```

Hand confirmation: no privileged-only path reported as U-High; every T-High statement includes compromised-role assumption; bounty scope for pure owner rug is OOS/architecture.
