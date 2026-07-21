# Role: code-signal manual triage

**Proof obligation:** `code_signal_obligations_reviewed`  
**Date:** 2026-07-10  
**Repo:** `/Users/buger/go/src/ssv-network`  
**Inventory:** `docs/audit/signal-inventory-full.json` (233 signals, 17 rules)  
**Filled checklist:** `docs/audit/signal-manual-checklist.md`  
**Method:** Manual read of production source at every artifact path under `contracts/` (skip test/mocks; interfaces treated as non-executable for mutation rules). High-volume rules batched by pattern with **every location listed** and dispositioned.

---

## 1. Per-rule summary

| Rule | Count | TP_BUG | TP_OBLIGATION | FP_SAFE | OUT_OF_SCOPE | NEEDS_HUMAN |
|------|------:|-------:|--------------:|--------:|-------------:|------------:|
| `solidity.unsafe-narrow-cast-reviewed` | 56 | 0 | 0 | 56 | 0 | 0 |
| `solidity.access-control-state-mutation` | 44 | 0 | 0 | 37 | 7 | 0 |
| `solidity.block-dependence` | 38 | 0 | 6 | 32 | 0 | 0 |
| `solidity.fixed-point-split-rounding` | 17 | 0 | 1 | 16 | 0 | 0 |
| `solidity.init-sanity-surface` | 14 | 0 | 4 | 7 | 3 | 0 |
| `solidity.solc-floating-pragma` | 11 | 0 | 11 | 0 | 0 | 0 |
| `solidity.signature-replay-domain-reviewed` | 11 | 0 | 0 | 11 | 0 | 0 |
| `solidity.assembly` | 10 | 0 | 0 | 9 | 1 | 0 |
| `solidity.eth-value-flow` | 10 | 0 | 1 | 9 | 0 | 0 |
| `solidity.erc20-value-flow` | 8 | 0 | 0 | 8 | 0 | 0 |
| `solidity.cross-contract-token-compatibility` | 3 | 0 | 0 | 3 | 0 | 0 |
| `solidity.external-receiver-custody` | 3 | 0 | 0 | 3 | 0 | 0 |
| `solidity.storage-pointer-initialized` | 3 | 0 | 0 | 3 | 0 | 0 |
| `solidity.low-level-call` | 2 | 0 | 0 | 2 | 0 | 0 |
| `solidity.reentrancy-boundary` | 1 | 0 | 1 | 0 | 0 | 0 |
| `solidity.allowance-race-reviewed` | 1 | 0 | 0 | 1 | 0 | 0 |
| `solidity.erc20-allowance-authority` | 1 | 0 | 0 | 1 | 0 | 0 |
| **TOTAL** | **233** | **0** | **24** | **198** | **11** | **0** |

### High-volume pattern notes

**unsafe-narrow-cast (56)**  
All production hits are intentional packing (`uint32` snapshot blocks, `uint64` packed fees / vUnits / timestamps) or `_safeUint64` / `PackingLib._pack` guarded conversions. Solidity 0.8 checked arithmetic covers mul/add overflow. No silent truncate→theft path under protocol bounds (MAX_EB, validatorsPerOperatorLimit, fee max).

**access-control (44)**  
Proxy `onlyOwner` for DAO/module upgrade; module `checkOwner()` for operator actions; `onlySSVStaking` on cSSV mint/burn. Seven interface-only locations OUT_OF_SCOPE. `setFeeRecipientAddress` is public but event-only for `msg.sender`.

**block-dependence (38)**  
Fee indices and cooldowns correctly depend on `block.number` / `block.timestamp` (not randomness). Six declare/execute fee-timeline hits are **TP_OBLIGATION** mapped to **SEC-SSV-01**.

---

## 2. New Medium+ candidates

| ID | Severity | Status |
|----|----------|--------|
| *(none from this pass)* | — | OpenGrep triage did **not** surface a new unprivileged Medium+ defect beyond the prior known set |

**No new TP_BUG.** Residual obligations only reinforce existing findings or Proof evidence gaps.

### Existing Med+ (unchanged; not re-discovered as new)

| ID | Severity | Worst-case (summary) | Signal map |
|----|----------|----------------------|------------|
| **SEC-SSV-01** | Medium | Upgrade-window operator fee execute: min→max fee (~43k×) without increase-limit; mass undercollateralization / liquidation risk | block-dependence on `SSVOperators` declare/execute (`:137–174`, dual `:159`) |
| **SEC-SSV-03** | Medium | Empty remove → re-register resets explicit EB → up to **64×** fee undercharge (MAX_EB/32) | Not a primary OpenGrep hit; prior manual hunt (`manual-hunt-notes.md`). Related obligation theme: fixed-point / EB accounting |

### Existing Low (cross-ref only)

| ID | Severity | Signal map |
|----|----------|------------|
| **SEC-SSV-02** | Low | fixed-point `SSVStaking.sol:202` when `totalStaked == 0` (fee orphan) |
| **SEC-SSV-04** | Low | No dedicated OpenGrep hit; liquidate without latest EB residual |

---

## 3. Cross-ref SEC-SSV-01..04

| Known issue | OpenGrep rule(s) | Representative locations | Disposition of signals |
|-------------|------------------|--------------------------|------------------------|
| **SEC-SSV-01** | `block-dependence` (+ fee fixed-point obligation theme) | `SSVOperators.sol:137,138,140,159,159,174` | TP_OBLIGATION (not re-filed as new TP_BUG) |
| **SEC-SSV-02** | `fixed-point-split-rounding` | `SSVStaking.sol:202` | TP_OBLIGATION |
| **SEC-SSV-03** | *(none direct)* | `SSVValidators` empty remove / EB zeroing (prior hunt) | N/A this inventory |
| **SEC-SSV-04** | *(none direct)* | `SSVClusters.liquidate` vs EB root freshness | N/A this inventory |

Upgrade fee guard code also sits next to `UPGRADE_TIMESTAMP` immutable (not listed as a separate narrow-cast signal). Access-control on `executeOperatorFee` is correctly operator-owner — the issue is **scale/guard completeness**, not missing ACL.

---

## 4. Recommended suppressions vs new obligations (Proof ownership)

### Suppress / accept as FP (high volume, low signal value)

| Rule | Recommendation | Rationale |
|------|----------------|-----------|
| `unsafe-narrow-cast-reviewed` | **Suppress pack** with annotation: “SSV packed types + 0.8.24 + `_safeUint64`/`PackingLib`” | 56/56 FP_SAFE; design-wide packing |
| `block-dependence` | **Suppress** fee-index / view accrual sites; **retain** declare/execute window under SEC-SSV-01 obligation | 32/38 pure intentional accrual |
| `signature-replay-domain-reviewed` | **Suppress entire rule for this pack** | 11/11 keccak ID/Merkle keys, zero permits |
| `assembly` | **Suppress** diamond `load()` + proxy delegatecall + array mstore | Standard pattern; deprecated RegisterAuth OOS |
| `storage-pointer-initialized` | **Suppress** | Assign-before-use loop pattern |
| `allowance-race-reviewed` | **Suppress** `SSVDAO:189` | False positive (vote flag) |
| `access-control-state-mutation` | **Suppress** interface artifacts; keep ownership evidence on proxy onlyOwner + checkOwner | 7 OOS interfaces |
| `solc-floating-pragma` | **Suppress** if build pin recorded (`hardhat.config.ts` 0.8.24) | Interfaces `^0.8.20` only |

### Keep as owned obligations (do not silent-suppress)

| Obligation theme | Locations / rule | Owner evidence needed |
|------------------|------------------|------------------------|
| **SEC-SSV-01** / `block_dependence_audited` + fee scale | `SSVOperators` declare/execute + upgrade timestamp | known-issue YAML + tripwire `verify-sec-ssv-01-fee-scale.mjs` |
| **SEC-SSV-02** / `fixed_point_rounding_reviewed` | `SSVStaking._syncFees` empty supply | known-issue YAML Low |
| `reentrancy_protected` | `CoreLib.transferBalance` call-site matrix | Doc: which externals are `nonReentrant` vs intentional CEI-only |
| `eth_value_handled` | ETH credit paths + CoreLib send | CEI notes; payable register/deposit/migrate |
| `deployment_init_sanity_complete` | `SSVNetwork.initialize`, Views init, `initializeSSVStaking` | Deploy/upgrade scripts + param bounds |
| `solc_version_pinned` | interface floating pragmas | hardhat multi-version pin evidence |
| `erc20_value_conserved` / token identity | stake/unstake/rescue | SSV is standard ERC20 assumption (no fee-on-transfer) |

### Not recommended as new Med+ filings from sensors alone

- View-only `getBurnRateSSV` `uint64` wrap truncation under extreme validator counts  
- `uint32(block.number)` century-scale domain  
- `uint192(amount)` unstake packing (already near-miss in `manual-hunt-notes.md`)  
- Admin misconfig of init params (owner/deploy trust model)

---

## 5. Pattern dispositions (quick reference)

| Pattern | Disposition |
|---------|-------------|
| `uint32(block.number)` / fee index accrual | FP_SAFE |
| `_safeUint64` / pack with MaxValue/Precision | FP_SAFE |
| Proxy `onlyOwner` + module delegate | FP_SAFE |
| Interface-only “mutation” | OUT_OF_SCOPE |
| keccak256 cluster/validator/merkle keys | FP_SAFE (not signatures) |
| BPS / PRECISION floor division | FP_SAFE (intentional dust) |
| Empty cSSV acc update skip | TP_OBLIGATION → SEC-SSV-02 |
| Fee declare/execute timestamps | TP_OBLIGATION → SEC-SSV-01 |
| Diamond storage assembly | FP_SAFE |
| ETH `.call` + checked success | TP_OBLIGATION reentrancy evidence |
| Floating `^0.8.20` on interfaces | TP_OBLIGATION pin evidence |
| Deprecated `RegisterAuth` assembly | OUT_OF_SCOPE |

---

## 6. Counts for verifier

| Metric | Value |
|--------|------:|
| Signals reviewed | **233 / 233** |
| Rules covered | **17 / 17** |
| **TP_BUG (new)** | **0** |
| TP_OBLIGATION | 24 |
| FP_SAFE | 198 |
| OUT_OF_SCOPE | 11 |
| NEEDS_HUMAN | 0 |
| New Medium+ candidates from this pass | **0** |
| Prior Med+ still retained | **2** (SEC-SSV-01, SEC-SSV-03) |
| Prior Low still retained | **2** (SEC-SSV-02, SEC-SSV-04) |

**Final statement:** Thorough OpenGrep manual triage complete. **No new bugs.** Sensors largely fire on intentional packed accounting, diamond storage, and owner/operator ACL. Actionable residuals remain the known SEC-SSV set plus Proof evidence ownership for reentrancy call-sites, deployment init, and compiler pin.
