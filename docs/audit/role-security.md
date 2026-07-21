# Security role — hostile-input pass

**Date:** 2026-07-10  
**Repo:** `/Users/buger/go/src/ssv-network`  
**Stance:** Externally reachable surfaces; unprivileged attacker preferred. Immunefi Medium+ only.  
**Excluded from re-file:** SEC-SSV-01, SEC-SSV-02, SEC-SSV-03, SEC-SSV-04  

## Verdict

**No new Medium+ Immunefi-eligible findings.**

Hostile-input review of reentrancy, callbacks, bulk gas, whitelist contracts, oracle commit/update, access control, and staking hooks did not produce a new Med+ issue beyond known SEC-SSV-01..04.

## Surfaces reviewed

| Surface | File(s) | Focus |
|---------|---------|--------|
| ETH out | `CoreLib.transferBalance` | low-level `call`; failure → `ETHTransferFailed` |
| Cluster value | `SSVClusters` liquidate/withdraw/deposit/reactivate/migrate/`updateClusterBalance` | CEI, `nonReentrant` gaps, auto-liq payout |
| Operators | `SSVOperators` earnings withdraw/remove/fee execute | CEI + guard; fee bounds |
| Whitelist | `OperatorLib.updateClusterOperatorsOnRegistration`, `SSVOperatorsWhitelist` | bitmap + legacy + ERC165 contract; `isWhitelisted` via interface `view` → `staticcall` |
| Validators | `SSVValidators` bulk register/remove/exit | length checks; no max bulk size (caller-paid gas); EB empty-reset path = SEC-SSV-03 |
| Oracle | `SSVDAO.commitRoot` | oracle-only; mono block; equal-weight freeze; quorum |
| Staking | `SSVStaking`, `CSSVToken` | 1:1 mint/burn; `onCSSVTransfer` auth; empty-supply fees = SEC-SSV-02; `MAX_PENDING_REQUESTS` |
| Proxy ACL | `SSVNetwork` | DAO/admin/`rescueERC20` `onlyOwner` on proxy; modules trust delegatecall |

## Guard / CEI facts

- Shared diamond reentrancy slot (`SSVReentrancyGuardLib` / `SSVStorageReentrancy`).
- Guarded value paths: liquidate*, withdraw, reactivate, updateClusterBalance, operator earnings/remove, staking stake/unstake/withdraw/claim/syncFees/rescue, `withdrawNetworkSSVEarnings`.
- Intentionally unguarded (no ETH/token out before state commit on happy path): `deposit`, `migrateClusterToETH`, register/remove validators. Whitelist external call is Solidity `view` → `staticcall` (cannot mutate; BadOperator whitelist reentry cannot withdraw).
- `CoreLib.transferBalance`: state written before ETH `call` on guarded paths; reentry into other `nonReentrant` functions reverts.
- `onCSSVTransfer`: `msg.sender == CSSV_ADDRESS`; no external value call; CSSV constructed with **proxy** as `ssvStaking`; mint/burn skip hook when `msg.sender == proxy`.

## Access control facts

- Owner-only: network fee params, liquidation params, oracle replace/quorum/cooldown/minBlocks, module upgrade, SSV network earnings withdraw, `rescueERC20`.
- `commitRoot`: `oracleIdOf[msg.sender] != 0`.
- Operator owner: `OperatorLib.checkOwner`.
- Cluster mutators: owner keyed by `keccak256(owner, operatorIds)` / registration owner = `msg.sender`.
- Module bodies do not re-check `onlyOwner` (correct under proxy pre-check + delegatecall).

## Attack classes checked (result)

| Class | Result |
|-------|--------|
| Reentrancy double-pay (liquidate/withdraw/claim/operator withdraw) | Blocked (guard + CEI); mocks exist for claim/withdraw/operator paths |
| Whitelist callback state mutation | Blocked by `staticcall` on interface `view` |
| CSSV hook spoof / double settle | NotCSSV without token; settle is index-based (no double pull) |
| Bulk register OOG / cross-user grief | No hard cap; gas paid by caller; solvency uses projected vUnits |
| `MAX_PENDING_REQUESTS` (2000) | Caps per-user queue; self-footgun only; withdraw processes all matured in one tx |
| Oracle unprivileged forge EB | Cannot; needs commit + Merkle leaf `keccak256(keccak256(abi.encode(clusterId, EB)))` + latest root |
| Empty cSSV DoS of `commitRoot` | Temporary; any stake of `MINIMAL_STAKING_AMOUNT` restores; not permanent user-fund freeze |
| Proxy admin bypass via fallback | Fallback → views only; admin selectors explicit + `onlyOwner` |
| `msg.value` not credited | Payable paths credit `cluster.balance` (or set on migrate) |
| ETH reject freeze | Recipient-controlled (operator/claimer contract that reverts on receive) — self-grief |

## Residuals (not Med+ / not re-filed)

| Item | Why not new Med+ |
|------|------------------|
| SEC-SSV-01 fee execute guard | Already filed Medium |
| SEC-SSV-03 empty EB reset undercharge | Already filed Medium |
| SEC-SSV-02 empty cSSV fee orphan | Already filed Low |
| SEC-SSV-04 liquidate without latest EB | Already filed Low |
| Pool shortfall if liquidators lag (SSV-10 class) | Operational / design buffer |
| `hasVoted` never cleared | Storage growth under oracle keys; not unprivileged fund impact |
| `delegatecall(address(0))` silent success if module unset | Upgrade-window Low (UP-03); owner sequencing |
| Unguarded deposit/register reentry noise | No double-credit primitive found |

## Summary

Hostile-input security pass on production modules: **0 new Immunefi Medium+ findings**. Existing SEC-SSV-01 and SEC-SSV-03 remain the Med+ set; this pass did not expand that set.
