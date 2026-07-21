# Adversarial Audit — SSV Staking + EB (Agent)

**Date:** 2026-07-09  
**Scope:** Production contracts only (`contracts/**`, excluding mocks/tests/harnesses)  
**Focus modules:**
- `contracts/modules/SSVStaking.sol`
- `contracts/token/CSSVToken.sol`
- `contracts/libraries/storage/SSVStorageStaking.sol`
- `contracts/libraries/storage/SSVStorageEB.sol`
- Related: `SSVDAO.commitRoot`, `ProtocolLib.networkTotalEarnings`, `ClusterLib` EB paths, `SSVClusters.updateClusterBalance`

**Stance:** Protocol-accounting + security. Prefer unprivileged attackers. Exclude pure admin/DAO-only misconfig without unprivileged path.

**Immunefi medium (SSV Network):** griefing, temporary freezing of funds, theft of gas, block stuffing.  
**High:** permanent freeze / theft of funds.

---

## Verdict

### No Medium+ Immunefi-eligible findings (honest empty)

After line-level review of staking share/reward math, empty-liquidity fee handling, claim/withdraw reentrancy, CSSV transfer settlement, ERC-20 assumptions, and EB oracle commit/update flows, **no unprivileged Medium+ issue** was substantiated with a clear fund-theft, permanent freeze of *user* funds, or cross-user griefing path.

Residual items below are **Low / Informational / known design** and are **not** filed as Med+ Immunefi findings.

---

## Hunt vector results

| Vector | Result |
|---|---|
| 1. Share/price inflation (empty totalSupply first depositor, rounding) | **Not applicable / safe.** cSSV is 1:1 mint/burn receipt, not vault shares. No share-price donation path. |
| 2. EB oracle update trust / stale / order-of-ops steal/freeze | **Permissioned oracles + Merkle binding.** Unprivileged callers can only apply *already committed* roots with valid proofs. Auto-liquidation on EB update is intentional. |
| 3. Reward accrual under zero stake / empty liquidity | **Known design (BUG-6).** Fees during `totalSupply==0` never enter `accEthPerShare`; ETH accounting remains but is unclaimable. No unprivileged force beyond natural empty market. |
| 4. Reentrancy on withdraw/claim | **Protected.** Value paths use shared diamond reentrancy guard; CEI on claim. `onCSSVTransfer` has no external calls. |
| 5. ERC-20 non-standard / fee-on-transfer | **N/A for production.** SSV is standard OZ ERC-20; cSSV mint is gated to staking; `rescueERC20` blocks SSV/cSSV. |

---

## Obligation classes reviewed

| Class | Assessment |
|---|---|
| `erc20_value_conserved` | **Holds for SSV principal.** `stake` transfers then mints 1:1; `requestUnstake` burns then records request; `withdrawUnlocked` pays recorded amounts. Invariant: `cSSV.totalSupply + Σ pending unstake amounts ≤ SSV.balanceOf(network)` (equality absent external SSV donations). |
| `fixed_point_rounding_reviewed` | **Floor-safe for solvency.** `accEthPerShare` and `_settle` floor; claim truncates to `ETH_DEDUCTED_DIGITS`. Rounding favors the pool (orphaned dust), not the claimant. No proven over-claim. |
| `empty_liquidity_reward_time_reviewed` | **Explicit skip when `totalStaked == 0`.** Division-by-zero avoided; fees not backfilled to later stakers. Documented as BUG-6 in `docs/SPEC.md`. |
| `reentrancy_protected` | **Value-moving staking functions** (`stake`, `requestUnstake`, `withdrawUnlocked`, `claimEthRewards`, `syncFees`, `rescueERC20`) use `nonReentrant` on the shared storage slot. Claim does state writes before `CoreLib.transferBalance`. |

---

## Residual notes (not Med+ findings)

### R1 — Zero cSSV supply: network fees never enter accumulator (known BUG-6)

- **Severity if forced:** Low / Informational (protocol revenue accounting orphan; not user principal)
- **Immunefi eligibility:** **No** as Med+ — no unprivileged attacker path to force empty supply against others; known/documented; not theft of user funds
- **Reachability:** Anyone may call `syncFees` when `ICSSVToken.totalSupply() == 0` (pre-first-stake, or after all cSSV burned via unstake requests)
- **Impact:** Fees for that window never increase `accEthPerShare`. Later stakers cannot claim them. There is **no** `withdrawNetworkETHEarnings` (only SSV-side `withdrawNetworkSSVEarnings`). Orphaned fee ETH remains in the contract’s free balance / accounting indefinitely
- **Evidence:**

```199:206:contracts/modules/SSVStaking.sol
        uint256 totalStaked = ICSSVToken(CSSV_ADDRESS).totalSupply();
        if (totalStaked != 0) {
            newFeesWei = PackedETHLib.unpack(packedNewFees);
            s.accEthPerShare += uint128((newFeesWei * PRECISION) / totalStaked);
        }

        s.stakingEthPoolBalance = current;
```

- Spec acknowledgment: `docs/SPEC.md` Q “What happens if `syncFees` is called when `totalStaked == 0`?” → “Fees accrued during this period are effectively lost to stakers (see BUG-6)”
- Test intent: `test/e2e/staking/staking-edge-cases.test.ts` — “Zero cSSV supply — fees are unclaimable”
- Upgrade mitigation: `docs/UPGRADE_PLAYBOOK.md` seeds an initial stake so `totalStaked > 0` for oracle quorum
- **Why not admin-only / out of scope:** Unprivileged can call `syncFees`, but impact is protocol-revenue orphan during empty market, not attacker-directed theft/freeze of another user’s stake
- **Obligation class:** `empty_liquidity_reward_time_reviewed`

---

### R2 — First-depositor / share inflation

- **Severity:** N/A
- **Why safe:** `stake` mints `amount` cSSV after `transferFrom` of the same `amount` SSV. Rewards use `accEthPerShare` over `totalSupply`, not share-price of an ETH/SSV pool. Donating SSV/ETH to the contract does not mint cSSV or inflate reward index in an attacker-profitable way (SSV donation is self-stuck; ETH donation only improves physical solvency)
- **Evidence:** `SSVStaking.stake` L43–59; `CSSVToken.mint` onlySSVStaking

---

### R3 — Claim / transfer reentrancy

- **Severity:** N/A (no issue found)
- **Evidence:**
  - `claimEthRewards`: updates `accrued`, `stakingEthPoolBalance`, `ethDaoBalance` then `CoreLib.transferBalance` under `nonReentrant` (L113–150)
  - `withdrawUnlocked`: mutates request array then ERC-20 transfer under `nonReentrant` (L98–107)
  - `onCSSVTransfer`: only storage (`_syncFees` / `_settle`); no ETH/token external call (L173–181)
  - Guard is diamond-scoped (`SSVReentrancyGuardLib` + `SSVStorageReentrancy`) so cross-module reentry into other `nonReentrant` functions fails
- **Note:** Several non-staking paths intentionally omit the guard (`deposit`, validator register/remove). Claim-time ETH callback into those paths does not restore claimed rewards (CEI already applied)
- **Obligation class:** `reentrancy_protected`

---

### R4 — ERC-20 fee-on-transfer / non-standard token

- **Severity:** N/A for production token set
- **Evidence:** Production SSV (`contracts/token/SSVToken.sol`) is standard OZ ERC-20/Burnable. Staking uses `transferFrom`/`transfer` boolean check, not `SafeERC20` (acceptable for known token). `rescueERC20` explicitly forbids SSV and cSSV (L156–160)
- **If a non-SSV fee-on-transfer were ever configured as `s.token`:** mint could desync from received amount — deployment/config issue, not unprivileged runtime bug

---

### R5 — EB oracle commit / update (unprivileged surface)

- **Severity:** N/A for unprivileged steal
- **Reachability:**
  - `commitRoot`: only addresses in `oracleIdOf` (`SSVDAO.sol` L168–220)
  - `updateClusterBalance`: anyone with valid Merkle proof against `ebRoots[latestCommittedBlock]`
- **Impact if oracles collude:** Inflated EB can auto-liquidate clusters to the updater (`_liquidateAfterEBUpdateIfNeeded` → `_executeLiquidation` pays `msg.sender`) — **oracle trust / admin set**, out of scope for unprivileged Immunefi
- **Unprivileged:** Cannot forge leaves (`keccak256(keccak256(abi.encode(clusterId, effectiveBalance)))`); cannot commit roots; cannot use non-latest root (`MustUseLatestRoot`); rate-limited by `minBlocksBetweenUpdates`
- **Empty cSSV DoS of commits:** `ZeroCSSVSupply` / `InsufficientCSSVSupply` when supply &lt; oracle count — temporary EB update stall, fixable by any party staking `MINIMAL_STAKING_AMOUNT`. Temporary operational DoS of *oracle commits*, not permanent freeze of user cluster/stake balances
- **Evidence:** `SSVDAO.commitRoot` L168–220; `SSVClusters._verifyMerkleProof` L446–451; `_verifyEBStaleness` L435–443

---

### R6 — Rounding dust not redistributed (spec mismatch)

- **Severity:** Informational
- **Evidence:** On full exit, remainder `&lt; ETH_DEDUCTED_DIGITS` is zeroed in `accrued` without reducing pool and without bumping `accEthPerShare` (`SSVStaking.sol` L122–130, L144–145). SPEC claims forfeited dust is “redistributed to remaining stakers”; implementation **orphans** sub-precision wei in the pool
- **Impact:** Dust only; not Med+ theft/freeze
- **Obligation class:** `fixed_point_rounding_reviewed`

---

### R7 — Phantom network fee accrual vs physical ETH (pre-existing liquidator-dependent design)

- **Severity:** Residual Low (systemic, not staking-specific)
- **Mechanism:** Cluster fee settlement floors balance at 0 when usage exceeds balance (`ClusterLib.updateBalanceWithEB`), while `daoTotalEthVUnits` continues to drive `networkTotalEarnings` until liquidation removes validators. Operator snapshots similarly accrue on index updates
- **Impact:** If liquidators are inactive long enough, accounting claimables (operator earnings + staking `ethDaoBalance`) can exceed free ETH; later `claimEthRewards` / operator withdraw can `ETHTransferFailed` (temporary freeze of *rewards*, not SSV principal)
- **Why not Med+ staking finding:** Liquidation threshold + third-party liquidate are the intended backstop; same pattern exists for operator withdrawals independent of staking; no clean unprivileged exploit beyond “don’t liquidate”

---

### R8 — `MAX_PENDING_REQUESTS = 2000` single-shot `withdrawUnlocked`

- **Severity:** Informational / Low footgun (self-inflicted)
- **Evidence:** `calculateTotalUnfrozenBalance` processes **all** matured requests in one tx; no pagination (`SSVStaking.sol` L230–245). Cap enforced at request time (L83–85)
- **Test:** e2e successfully withdraws 2000 matured requests under Hardhat gas (`staking-edge-cases.test.ts`)
- **Why not Med+:** Cannot create requests for another user; self-grief / design limit. No proven mainnet permanent OOG freeze demonstrated in this review

---

## Source map (key production paths)

| Path | File:lines | Notes |
|---|---|---|
| Stake 1:1 | `contracts/modules/SSVStaking.sol:43-59` | `nonReentrant`, settle then transfer+mint |
| Unstake request | `SSVStaking.sol:65-93` | Settle full bal, burn cSSV, push request |
| Withdraw SSV | `SSVStaking.sol:98-107` | Pop matured, transfer SSV |
| Claim ETH rewards | `SSVStaking.sol:113-150` | Dual subtract pool + `ethDaoBalance` |
| Fee sync / empty supply | `SSVStaking.sol:183-207` | Skip `accEthPerShare` if supply 0 |
| cSSV transfer hook | `contracts/token/CSSVToken.sol:26-30` → `SSVStaking.onCSSVTransfer` | Pre-transfer settle both sides |
| Staking storage | `contracts/libraries/storage/SSVStorageStaking.sol` | `accEthPerShare`, pool, requests, oracles |
| EB storage | `contracts/libraries/storage/SSVStorageEB.sol` | roots, cluster EB, frozen voting supply |
| DAO earnings | `contracts/libraries/ProtocolLib.sol:84-90` | PackedETH accrual from `daoTotalEthVUnits` |
| Root commit | `contracts/modules/SSVDAO.sol:168-220` | Equal-weight quorum over frozen cSSV supply |
| EB update + auto-liq | `contracts/modules/SSVClusters.sol:349-553` | Proof + vUnits + optional liquidation |

---

## Conclusion

**Medium+ Immunefi-eligible issues in focus modules: none (honest empty).**

The staking design avoids classic vault inflation by using 1:1 cSSV receipts and a standard reward accumulator. Value-moving paths are reentrancy-guarded. EB updates usable by unprivileged actors are constrained by oracle-committed Merkle roots.

The most material residual is **known empty-supply fee orphaning (BUG-6)** and liquidator-dependent physical ETH solvency — neither meets the bar for a new unprivileged Med+ report under the criteria above.
