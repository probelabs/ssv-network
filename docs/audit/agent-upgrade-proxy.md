# Audit: Upgrade / Proxy / Value-Flow Surfaces

**Scope:** `SSVNetwork.sol`, `SSVProxy.sol`, `contracts/upgrades/**`, `SSVToken.sol`, `ProtocolLib.sol`, non-admin edges of `SSVDAO.sol`, `whitelisting/**`, with cross-checks into modules touched by routing/migration/staking sinks.

**Lens:** Medium+ Immunefi-eligible issues preferred; unprivileged reachability preferred. Pure admin misconfig / owner-only upgrade mistakes out of scope unless unprivileged users can force bad post-upgrade state.

**Method:** Manual review of delegatecall routing, diamond storage layout vs v1.2.0, upgrade initializer, ETH custody paths, migration one-way integrity, staking↔DAO fee sink coupling.

---

## Executive Summary

| ID | Title | Severity | Immunefi-eligible? | Unprivileged? |
|----|-------|----------|--------------------|---------------|
| UP-01 | Pre-upgrade fee declarations execute as ETH fees (`UPGRADE_TIMESTAMP` incomplete) | **Medium** | Yes | Operator owner (not global admin) |
| UP-02 | ETH network fees orphaned when `cSSV.totalSupply() == 0` | **Low–Medium** | Borderline (yield freeze, not principal) | Yes (`syncFees` / stake path) |
| UP-03 | `delegatecall` to `address(0)` for unset modules silently succeeds | **Low** | Weak (needs non-atomic upgrade window) | Yes during incomplete upgrade |
| — | Storage layout v1.2.0 → v2.0.0 | Info | N/A | N/A — **verified append-only / rename-safe** |
| — | Proxy `onlyOwner` gating of admin module entrypoints | Info | N/A | N/A — **sound** |
| — | Initializer re-init / front-run | Info | N/A | N/A — **not relevant on live proxy** |

No Critical/High unprivileged fund-drain found on the reviewed surfaces. Highest-confidence issue is **UP-01** (migration fee-declaration guard is incomplete).

---

## Findings

### UP-01 — Pre-upgrade `OperatorFeeChangeRequest` can execute as ETH fee after upgrade

**Severity:** Medium  
**Immunefi eligibility:** Yes (incorrect fee activation → excess ETH charged from cluster balances to operator)  
**Reachability:** Operator owner with a pending declaration whose `approvalBeginTime > UPGRADE_TIMESTAMP`

#### Evidence

v1.2.0 stores shrunk **SSV** fees in `operatorFeeChangeRequests[id].fee`:

```solidity
// v1.2.0 SSVOperators.declareOperatorFee
s.operatorFeeChangeRequests[operatorId] = OperatorFeeChangeRequest(
    shrunkFee, // fee.shrink() with SSV scale (/ 10_000_000)
    uint64(block.timestamp) + sp.declareOperatorFeePeriod,
    ...
);
```

v2.0.0 `executeOperatorFee` reinterprets the same slot as **PackedETH** and writes `operator.ethFee`:

```146:175:contracts/modules/SSVOperators.sol
    function executeOperatorFee(uint64 operatorId) external override {
        ...
        if (feeChangeRequest.approvalBeginTime <= UPGRADE_TIMESTAMP) {
            revert LegacyOperatorFeeDeclarationInvalid();
        }
        ...
        if (PackedETH.wrap(feeChangeRequest.fee).gt(sp.operatorMaxFee)) revert FeeTooHigh();
        if (feeChangeRequest.fee != 0 && feeChangeRequest.fee < PackedETH.unwrap(sp.minimumOperatorEthFee)) revert FeeTooLow();

        Operator storage operator = s.operators[operatorId];
        OperatorLib.updateSnapshotSt(operator, operatorId);
        operator.ethFee = PackedETH.wrap(feeChangeRequest.fee);
        ...
    }
```

Scale mismatch:

| | SSV (v1) | ETH (v2) |
|--|----------|----------|
| Pack divisor | `10_000_000` | `100_000` |
| Unpacked from same raw `R` | `R * 1e7` wei SSV | `R * 1e5` wei ETH |

So `eth_fee_wei = ssv_fee_wei / 100` when the raw packed word is reused.

#### Why the guard fails

`declareOperatorFeePeriod` is 7 days (`604800`). Declaration sets:

`approvalBeginTime = now + 7d` → always **in the future** at declare time.

Guard only rejects `approvalBeginTime <= UPGRADE_TIMESTAMP`.

Therefore any declaration still in its **waiting** window at upgrade has `approvalBeginTime > upgrade moment` and **passes** the legacy check—even though the fee word is still SSV-scaled.

Additionally, mainnet config bakes:

```json
"upgradeTimestamp": 1776672000
```

(`deployments/mainnet/config.json` — ~2026-04-20 UTC). If the upgrade executes after that timestamp (or is delayed), the guard is even weaker: essentially all non-ancient declarations satisfy `beginTime > UPGRADE_TIMESTAMP`.

#### Impact

1. Operator executes pending SSV declaration post-upgrade.
2. `ethFee` becomes the SSV packed raw value interpreted under ETH packing.
3. Absolute bounds (`minOperatorEthFee` / `maxOperatorEthFee`) still apply after governance sets them — so values are clamped to the ETH fee band, not arbitrary.
4. Within that band, the operator can activate a fee that was **never declared under ETH rules** and **never checked against ETH `operatorMaxFeeIncrease`** (increase limit is only on `declareOperatorFee`, not `executeOperatorFee`).
5. Cluster owners then burn ETH to the operator at that rate until they leave / operator reduces fee.

Not a global unprivileged drain, but it mis-migrates operator fee state and can over-charge clusters relative to intended ETH fee onboarding (`ensureETHDefaults` → `DEFAULT_OPERATOR_ETH_FEE`).

#### Fix direction

- Clear all `operatorFeeChangeRequests` in `initializeSSVStaking`, **or**
- Reject any request with `approvalEndTime <= UPGRADE_TIMESTAMP + declarePeriod` / stamp a “generation” id, **or**
- Compare against a monotonic `upgradeBlock` and wipe on first post-upgrade touch, **or**
- Store asset type / version in the fee request struct (append-only).

Operational mitigation (incomplete): operators cancel pending declarations before upgrade; DAO sets tight `maxOperatorEthFee` before modules go live (batch ordering helps but does not remove in-band wrong fees).

---

### UP-02 — Network ETH fees orphaned when `cSSV.totalSupply() == 0`

**Severity:** Low–Medium (protocol revenue permanently unclaimable; user principal not frozen)  
**Immunefi eligibility:** Borderline — closer to “loss of yield / permanent freeze of protocol-owned cashflow” than user deposit freeze  
**Reachability:** Anyone calling `syncFees` / `stake` / transfer hook while supply is zero

#### Evidence

```183:207:contracts/modules/SSVStaking.sol
    function _syncFees(StorageStaking storage s) internal {
        StorageProtocol storage sp = SSVStorageProtocol.load();

        PackedETH current = sp.networkTotalEarnings();
        sp.ethDaoBalance = current;
        sp.ethDaoIndexBlockNumber = uint32(block.number);

        PackedETH previous = s.stakingEthPoolBalance;
        if (current.lte(previous)) {
            s.stakingEthPoolBalance = current;
            return;
        }

        PackedETH packedNewFees = current.sub(previous);
        uint256 newFeesWei;

        uint256 totalStaked = ICSSVToken(CSSV_ADDRESS).totalSupply();
        if (totalStaked != 0) {
            newFeesWei = PackedETHLib.unpack(packedNewFees);
            s.accEthPerShare += uint128((newFeesWei * PRECISION) / totalStaked);
        }

        s.stakingEthPoolBalance = current;
        emit FeesSynced(newFeesWei, s.accEthPerShare);
    }
```

When `totalStaked == 0`:

- `accEthPerShare` is **not** increased.
- `stakingEthPoolBalance` is still advanced to `current`.
- Later fees only distribute the delta after that watermark.

There is **no** DAO `withdrawNetworkETHEarnings` — ETH network fees are staker-only. Orphaned amounts remain as dead weight in `ethDaoBalance` / `stakingEthPoolBalance` with no claim path.

Also applies on first `stake()` because mint happens **after** `_syncFees`:

```43:59:contracts/modules/SSVStaking.sol
    function stake(uint256 amount) external nonReentrant {
        ...
        _syncFees(s);   // supply still 0 on first stake
        _settle(msg.sender, s);
        ...
        ICSSVToken(CSSV_ADDRESS).mint(msg.sender, amount);
```

Documented in SPEC as BUG-6. Upgrade playbook seeds `initialStakeAmount` to reduce the post-upgrade window; that does not fix later full-unstake windows.

#### Impact

Permanent loss of ETH protocol revenue accrued in zero-supply windows. Does not steal user cluster/operator balances; excess ETH sits in the proxy with no withdraw API.

#### Fix direction

- Accrue orphaned fees into a residual pool claimable by next stakers, or DAO, or burn-to-stakers on next non-zero supply; do not advance `stakingEthPoolBalance` without distributing (or keep a separate `orphanedFees` bucket).

---

### UP-03 — Unset module slot → `delegatecall(address(0))` returns success

**Severity:** Low  
**Immunefi eligibility:** Weak (requires incomplete upgrade / owner zeroing a module; SAFE multi-send is usually atomic)  
**Reachability:** Any user calling a routed function whose module address is still `0`

#### Evidence

```7:29:contracts/SSVProxy.sol
    function _delegate(address implementation) internal {
        assembly {
            calldatacopy(0, 0, calldatasize())
            let result := delegatecall(gas(), implementation, 0, calldatasize(), 0, 0)
            ...
        }
    }
```

EVM `delegatecall` to an empty account succeeds with empty returndata. No zero-address check.

v2 routes new entrypoints to **new** enum slots:

- `SSV_STAKING` (5) — was not present in v1.2.0
- `SSV_VALIDATORS` (6) — was not present in v1.2.0

After `upgradeToAndCall` and **before** `updateModule(5/6, ...)`, calls such as `stake`, `registerValidator`, `claimEthRewards` hit `address(0)` and **appear to succeed** without state changes (no token pull, no mint, no validator write).

`CoreLib.setModuleContract` rejects non-contracts but cannot be used to set `address(0)`; it does not help the default-zero window.

#### Impact

False success / UX breakage during a non-atomic upgrade. Not a direct theft path (value-transferring logic never runs). Risk rises if modules are updated in separate SAFE txs without MultiSend.

#### Fix direction

In `_delegate`, revert if `implementation == address(0)` (and optionally if `extcodesize == 0`).

---

## Surfaces Reviewed — No Medium+ Issue Found

### Storage layout (v1.2.0 → v2.0.0)

Compared to [v1.2.0 `SSVStorageProtocol`](https://github.com/ssvlabs/ssv-network/blob/v1.2.0/contracts/libraries/SSVStorageProtocol.sol) and [v1.2.0 `SSVStorage`](https://github.com/ssvlabs/ssv-network/blob/v1.2.0/contracts/libraries/SSVStorage.sol):

| Area | Verdict |
|------|---------|
| `StorageProtocol` SSV fields | Renamed in place (`minimumBlocksBeforeLiquidation` → `…SSV`, etc.); slots preserved |
| ETH / EB fields | Appended after legacy tail — OK |
| `StorageData.ethClusters` | Appended after whitelist bitmap — OK |
| `SSVModules` enum | `SSV_STAKING`, `SSV_VALIDATORS` appended — OK |
| `Operator` struct | ETH fields appended after `snapshot` — OK for mapping values |
| `Snapshot.balance` / fees as user-defined `Packed*` | Same underlying `uint64` width as v1 |

Diamond slots remain `keccak256("ssv.network.storage.*") - 1` (distinct from OZ ERC-1967 / Ownable upgradeable layout).

### Proxy routing & access control

- Explicit function stubs on `SSVNetwork` select the module; unknown selectors hit non-payable `fallback` → `SSV_VIEWS` only.
- Owner-gated DAO/admin functions use `onlyOwner` **on the proxy** before `_delegate` — modules do not re-check owner; this is correct for delegatecall.
- `onCSSVTransfer` is publicly exposed on the proxy but module enforces `msg.sender == CSSV_ADDRESS`.
- `rescueERC20` is `onlyOwner` on proxy; module body has no owner check (harmless if module holds no tokens).
- No `receive()`; accidental plain ETH transfers revert; `msg.value` only accepted on payable cluster/validator paths.

### Upgrade initializer

```12:28:contracts/upgrades/mainnet/SSVNetworkSSVStakingUpgrade.sol
    function initializeSSVStaking(...) external onlyOwner reinitializer(3) {
        if (quorumBps == 0 || quorumBps > 10_000) revert InvalidQuorum();
        StorageStaking storage s = SSVStorageStaking.load();
        s.cooldownDuration = cooldownDuration;
        s.defaultOracleIds = defaultOracleIds;
        s.quorumBps = quorumBps;
        ...
    }
```

- Implementation constructors call `_disableInitializers()` — no implementation takeovers.
- Live proxy already initialized; `reinitializer(3)` + `onlyOwner` via `upgradeToAndCall` is the intended path.
- Does **not** attach modules / oracles / ETH fee params — those are separate owner txs (playbook). Not an unprivileged issue.

### Migration integrity (`migrateClusterToETH`)

- Requires `VERSION_SSV`; writes `ethClusters`, deletes `clusters` — one-way.
- Refunds full settled SSV balance; ETH collateral is `msg.value` with liquidation check.
- Dual-presence of SSV+ETH hashes reverts in `getClusterData`.
- Not `nonReentrant`; external interaction is SSV `transfer` only (token has no hooks) — low practical reentrancy risk with current `SSVToken`.

### ProtocolLib / staking fee sink coupling

- `ethDaoBalance` increases only via earnings settlement; decreases on `claimEthRewards` together with `stakingEthPoolBalance`.
- No second unprivileged sink for ETH DAO balance.
- `withdrawNetworkSSVEarnings` is SSV-only and owner-gated on the proxy.

### Whitelisting

- `BasicWhitelisting` is a simple owner-managed allowlist; no value custody.
- External `isWhitelisted` during registration is an untrusted view call (operator-chosen contract). Registration is not `nonReentrant`; whitelist reentrancy can interleave state writes, but ETH from `msg.value` is only committed to cluster storage at the end of a successful tx. Treated as **Low** griefing/state-noise for malicious operator contracts, not a clean theft primitive in this pass.

### `SSVToken.sol`

- Non-upgradeable Ownable ERC20; `mint` owner-only. No interaction with proxy upgrade path beyond being the configured `s.token`.

---

## Attack Ideas Explicitly Ruled Out / Weak

| Idea | Result |
|------|--------|
| Storage collision between modules via delegatecall | Modules use shared diamond slots only; immutables in module bytecode |
| Fallback selector privilege escalation | Admin selectors are explicit + `onlyOwner` on proxy |
| Steal ETH via deposit/migrate without balance credit | Payable paths credit `cluster.balance` or revert |
| `claimEthRewards` insolvency vs `ethDaoBalance` | Double-checks pool + DAO packed balances; dust truncates down |
| Initializer front-run on mainnet proxy | Already initialized; upgrade path owner-gated |
| CSSV hook drains rewards across transfer | Settles pre-transfer balances (correct accumulator pattern) |

---

## Recommended Priorities Before Mainnet Upgrade

1. **Fix UP-01** in `SSVOperators` / upgrade initializer (clear or version fee requests).
2. Revisit **UP-02** economics if zero-supply periods are realistic after launch.
3. Add `implementation != address(0)` in `SSVProxy._delegate` (UP-03 hardening).
4. Keep SAFE batch as a **single MultiSend**; verify module `5`/`6` attach before public traffic.
5. Confirm `upgradeTimestamp` is still meaningful at execution time (mainnet config value is already in the past relative to 2026-07-09).

---

## File Index (absolute)

| Path | Role |
|------|------|
| `/Users/buger/go/src/ssv-network/contracts/SSVNetwork.sol` | UUPS proxy facade + routing |
| `/Users/buger/go/src/ssv-network/contracts/SSVProxy.sol` | `delegatecall` helper |
| `/Users/buger/go/src/ssv-network/contracts/upgrades/mainnet/SSVNetworkSSVStakingUpgrade.sol` | `reinitializer(3)` |
| `/Users/buger/go/src/ssv-network/contracts/libraries/CoreLib.sol` | ETH/token transfer + `updateModule` |
| `/Users/buger/go/src/ssv-network/contracts/libraries/ProtocolLib.sol` | Network fee / DAO earnings |
| `/Users/buger/go/src/ssv-network/contracts/libraries/storage/SSVStorage*.sol` | Diamond storage |
| `/Users/buger/go/src/ssv-network/contracts/modules/SSVOperators.sol` | UP-01 execute path |
| `/Users/buger/go/src/ssv-network/contracts/modules/SSVStaking.sol` | UP-02 fee sync |
| `/Users/buger/go/src/ssv-network/contracts/modules/SSVClusters.sol` | Migration / ETH custody |
| `/Users/buger/go/src/ssv-network/contracts/token/SSVToken.sol` | ERC-20 |
| `/Users/buger/go/src/ssv-network/contracts/whitelisting/BasicWhitelisting.sol` | Example whitelist |
| `/Users/buger/go/src/ssv-network/deployments/mainnet/config.json` | `upgradeTimestamp`, fee bounds |

---

*Report generated from static analysis of the workspace tree; no mainnet state was queried on-chain in this pass.*
