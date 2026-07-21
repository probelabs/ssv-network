# SEC-SSV-01 — Immunefi form: Proof of Concept

## Proof of Concept (runnable)

### PoC package (secret gist)

https://gist.github.com/buger/871baf4cb5bdda361ab29d5edc8872f6

Contents:

- `README.md` — setup / copy / run
- `sec-ssv-01-upgrade-fee-guard.test.ts` — Hardhat suite (4 tests)

Harness helper `mockSetOperatorFeeChangeRequest` is **upstream** (`contracts/test/harness/SSVOperatorsHarness.sol`), not custom audit code. Deployed via `ssvOperatorsHarnessFixture`.

### Steps to reproduce

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0
npm ci

mkdir -p test/integration/audit
cp /path/to/sec-ssv-01-upgrade-fee-guard.test.ts \
   test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts

npx hardhat test test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts
```

### Expected result

**4 passing**

| Test | Shows |
|------|--------|
| Guard for `beginTime <= UPGRADE_TIMESTAMP` | Reverts legacy invalid |
| Guard miss `beginTime > UPGRADE_TIMESTAMP` | Execute succeeds |
| Increase-limit bypass | Declare rejects 5×; execute accepts injected request |
| Worst case min→max | ~43k× fee jump without declare checks |

### Notes

- PoC sets `UPGRADE_TIMESTAMP` in the past and injects fee requests to model residual/in-flight windows.
- Before claiming live mainnet impact: check pending `operatorFeeChangeRequests` on-chain.

### One-liner

```text
Runnable Hardhat PoC (4 tests): https://gist.github.com/buger/871baf4cb5bdda361ab29d5edc8872f6 — copy to test/integration/audit/ on ssv-network@v2.0.0, then npx hardhat test test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts (expect 4 passing).
```
