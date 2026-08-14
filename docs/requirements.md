# SSV Network — ReqProof audit overlay

External overlay ledger for [ssv-network](https://github.com/ssvlabs/ssv-network)
smart contracts under Immunefi-oriented adversarial review.

## Scope

- **Production:** `contracts/**` excluding `contracts/test/**` and mocks
- **Evidence-only:** `test/`, `scripts/`, `deployments/`, `abis/`
- **Mode:** `overlay_audit` (requirements live in `specs/`; traces authored in YAML)

## Spec layers

| Level | Path | Focus |
|-------|------|--------|
| STK | `specs/stakeholder` | User/operator value conservation and Immunefi-grade impacts |
| SYS | `specs/system` | Clusters, operators, validators, staking/cSSV, DAO |
| SW | `specs/software` | Libraries and module internals |
| INT | `specs/integration` | Cross-module flows (as needed) |

## Roles

Prefer `auditor`, `protocol-accounting-audit`, and ethereum_safety obligation
classes. Use `proof role` / `proof audit --check code_signal_obligations_reviewed`
with solidity/defi signal packs.

## Requirements map

Each active requirement is documented against protocol prose in
[SPEC.md](./SPEC.md), [FLOWS.md](./FLOWS.md), and [architecture.md](./architecture.md).

### STK-REQ-260709-SSV1 — Stakeholder value conservation

<!-- req: STK-REQ-260709-SSV1 -->

Stakeholder need: cluster owners, operators, and cSSV stakers require on-chain
fee, balance, earnings, and staking accounting that conserves SSV and ETH value
and resists unprivileged theft, freezes, and griefing under Immunefi Medium+
impacts.

- **AC-001:** Unprivileged callers cannot steal or permanently freeze user/operator SSV or ETH balances (cluster balances, operator earnings, or staking rewards) without corresponding authorized state transitions.
- **AC-002:** Fee/burn/revenue paths do not create or destroy SSV or ETH value outside documented fee math.
- **AC-003:** Staking/cSSV mint/burn and EB oracle paths preserve share and reward accounting under empty and partial deposit/stake states.

See SPEC §1 ETH Payments, §3 SSV Staking, §10 Accounting Formulas; FLOWS cluster
and staking sections.

### SYS-REQ-260709-C7S1 — Cluster balance solvency

<!-- req: SYS-REQ-260709-C7S1 -->

Cluster deposit/withdraw/liquidate/reactivate paths keep `cluster.balance`
consistent with transferred ETH/SSV, operator fee burn, and liquidation
thresholds. Unprivileged users cannot underfund indefinitely without liquidation
risk nor extract more than deposited + remaining balance.

Docs: SPEC §1, §2 (EB/vUnits), §8 SSVClusters, §10 fee settlement; FLOWS cluster
lifecycle.

### SYS-REQ-260709-0PS1 — Operator earnings conservation

<!-- req: SYS-REQ-260709-0PS1 -->

Operator registration, fee declaration, earnings accrual, and withdraw paths
conserve operator earnings in both ETH and SSV denominations: claimed amount
does not exceed the accrued snapshot balance after settlement; reentrancy and
malicious receiver callbacks cannot double-claim.

Docs: SPEC §1 Operator Fee Transition, §8 SSVOperators, §10 operator earnings;
FLOWS operator fee/earnings flows; [operators.md](./operators.md).

### SYS-REQ-260709-VA01 — Validator lifecycle bounds

<!-- req: SYS-REQ-260709-VA01 -->

Validator register/remove and bulk paths bind operators, cluster capacity, and
fee accounting so validators cannot register without solvent clusters or remove
leaving unpaid fee debt unaccounted.

Docs: SPEC §8 SSVValidators, §10 fee settlement on register/remove; FLOWS
validator lifecycle.

### SYS-REQ-260709-DA01 — DAO parameter bounds

<!-- req: SYS-REQ-260709-DA01 -->

DAO/network fee, liquidation-threshold, operator fee-cap/min, fee-increase limit,
quorum, and related protocol parameter updates are owner-authority-gated at the
SSVNetwork proxy and enforce coded bounds (packing precision; liquidation
threshold ≥ 21480 blocks; operatorMaxFeeIncrease ≤ BPS_DENOMINATOR; min/max
operator ETH fee range consistency; quorum in (0, BPS_DENOMINATOR]) so non-owners
cannot mutate parameters and out-of-range values the contracts bound are rejected.

Docs: SPEC §9 Access Control Matrix, §11 Governance Parameters; FLOWS DAO
governance; [roles.md](./roles.md).

### SYS-REQ-260709-STK — cSSV staking conservation

<!-- req: SYS-REQ-260709-STK -->

SSV stake / cSSV mint-burn, reward accrual, and empty-supply handling conserve
value: shares and underlying SSV do not mint free value under empty supply,
rounding, or stale fee windows. Accrual settles before state updates.

Docs: SPEC §3 SSV Staking (accumulator, dust, unstaking); FLOWS staking flows.

### SW-REQ-260709-CRX1 — CoreLib / packing value transfer

<!-- req: SW-REQ-260709-CRX1 -->

CoreLib token transfer helpers and packing arithmetic use checked precision and
reentrancy-safe external calls when moving value between protocol and users.

Docs: SPEC §6 Type System & Packing; architecture module/library layout in
[architecture.md](./architecture.md).

### INT-REQ-260709-XF01 — Cluster↔operator fee consistency

<!-- req: INT-REQ-260709-XF01 -->

Cross-module cluster fee settlement updates operator earnings and network fee
indices so cluster burns match operator accruals across SSVClusters and
SSVOperators.

Docs: SPEC §10 Accounting Formulas / Fee Settlement Rule; FLOWS fee settlement
across modules; integration tests under `test/integration/SSVNetwork/`.

### INT-REQ-260709-M7B2 — Modules↔library value transfer

<!-- req: INT-REQ-260709-M7B2 -->

Modules invoke CoreLib and packing helpers so SSV/ETH transfers and packed fee
math conserve value, reject precision overflow, and remain reentrancy-safe at the
library boundary.

Docs: SPEC §6 Type System & Packing; architecture CoreLib/reentrancy guard notes.

## Full requirement index (51 REQs)

Documents-as-evidence index for the overlay corpus. Each ID is also traced via
`traces.documented_by` to [SPEC.md](./SPEC.md) and this file. Detailed narrative
for the Immunefi parent family remains above; product-surface STK/SYS and SW/INT
children are listed here with one-line intent. Full accounting formulas live in
SPEC; step-by-step mutations in [FLOWS.md](./FLOWS.md).

### Stakeholder (STK) — 6

| ID | Intent |
|----|--------|
| STK-REQ-260709-SSV1 | Immunefi-grade SSV/ETH value conservation for owners, operators, stakers |
| STK-REQ-260722-0PR1 | Operator fee windows and withdrawable earnings |
| STK-REQ-260722-STK1 | cSSV 1:1 mint/burn and pro-rata ETH reward claims |
| STK-REQ-260722-71Q1 | Permissionless liquidation of underfunded clusters |
| STK-REQ-260722-G0V1 | DAO governance of fees, liquidation params, oracle set |
| STK-REQ-260722-0RC1 | Oracle propose/commit EB roots under quorum |

### System (SYS) — 23

| ID | Intent |
|----|--------|
| SYS-REQ-260709-C7S1 | Cluster balance solvency (deposit/withdraw/liquidate/reactivate/migrate) |
| SYS-REQ-260709-0PS1 | Operator earnings conservation |
| SYS-REQ-260709-VA01 | Validator lifecycle bounds |
| SYS-REQ-260709-DA01 | DAO parameter bounds |
| SYS-REQ-260709-STK | cSSV staking conservation |
| SYS-REQ-260722-DEP1 | Deposit credits cluster balance exactly |
| SYS-REQ-260722-WDW1 | Withdraw pays at most post-settlement balance |
| SYS-REQ-260722-QDT1 | Liquidate only underfunded clusters |
| SYS-REQ-260722-REA1 | Reactivate only when solvent collateral supplied |
| SYS-REQ-260722-MGT1 | Migrate SSV→ETH conserves residual value |
| SYS-REQ-260722-VREG | Validator register binds keys to cluster/operators |
| SYS-REQ-260722-VRMV | Validator remove clears keys and counts |
| SYS-REQ-260722-VEXT | Exit records intent without corrupting fee state |
| SYS-REQ-260722-REG1 | Operator register/remove updates registry ownership |
| SYS-REQ-260722-FEE1 | Operator fee declare/execute/cancel timing bounds |
| SYS-REQ-260722-ERN1 | Operator earnings withdraw conserved |
| SYS-REQ-260722-WHT1 | Private-mode operator whitelist enforcement |
| SYS-REQ-260722-STA1 | Stake/requestUnstake/withdrawUnlocked 1:1 lifecycle |
| SYS-REQ-260722-CMR1 | claimEthRewards / onCSSVTransfer settle accumulator |
| SYS-REQ-260722-EBX1 | updateClusterBalance Merkle/EB bounds |
| SYS-REQ-260722-RBT1 | commitRoot / replaceOracle / quorum authorization |
| SYS-REQ-260722-NWF1 | Network fee update and DAO SSV earnings withdraw |
| SYS-REQ-260722-PRM1 | Liquidation/fee parameter governance bounds |

### Software (SW) — 14

| ID | Intent |
|----|--------|
| SW-REQ-260709-CRX1 | CoreLib / packing value transfer safety |
| SW-REQ-260722-CS71 | SSVClusters module lifecycle internals |
| SW-REQ-260722-CB71 | ClusterLib hashing, balance, liquidation math |
| SW-REQ-260722-XPS1 | SSVOperators registration, fees, earnings |
| SW-REQ-260722-XPB1 | OperatorLib owner checks and snapshots |
| SW-REQ-260722-VA71 | SSVValidators register/remove/bulk paths |
| SW-REQ-260722-VB71 | ValidatorLib state mutations |
| SW-REQ-260722-STK1 | SSVStaking stake/unstake/claim paths |
| SW-REQ-260722-CSV1 | CSSVToken mint/burn authority |
| SW-REQ-260722-DA71 | SSVDAO parameter and oracle admin |
| SW-REQ-260722-WHT1 | SSVOperatorsWhitelist bitmap/contracts |
| SW-REQ-260722-PRX1 | SSVNetwork UUPS module routing |
| SW-REQ-260722-PKG1 | SSVPackedLib pack/unpack precision |
| SW-REQ-260722-PR71 | ProtocolLib fee indices and DAO earnings |

### Integration (INT) — 8

| ID | Intent |
|----|--------|
| INT-REQ-260709-XF01 | Cluster↔operator fee settlement consistency |
| INT-REQ-260709-M7B2 | Modules↔library value transfer boundary |
| INT-REQ-260722-VC71 | Validators↔clusters registration capacity/solvency |
| INT-REQ-260722-EBR1 | Clusters consume committed EB Merkle roots |
| INT-REQ-260722-XRC1 | DAO oracle admin and commitRoot quorum |
| INT-REQ-260722-XW71 | Operators↔whitelist on private-mode registration |
| INT-REQ-260722-PRX1 | Proxy delegatecall into registered modules |
| INT-REQ-260722-SCS1 | Staking↔cSSV mint/burn and transfer settle |

**Count check:** 6 STK + 23 SYS + 14 SW + 8 INT = **51 requirements**.
