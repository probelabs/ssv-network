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
