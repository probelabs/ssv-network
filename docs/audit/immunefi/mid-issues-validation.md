# Medium findings — detailed validation (SEC-SSV-01 / SEC-SSV-03)

**Date:** 2026-07-10  
**Tests (all green):**

```bash
npx hardhat test \
  test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts \
  test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
# → 9 passing
```

Same confidence bar as SEC-SSV-05: **mechanism 100%** where source + PoC agree; live impact called out separately.

---

## SEC-SSV-01 — incomplete upgrade fee execute guard

| Gate | Verdict |
|------|---------|
| **MECHANISM** | **100%** |
| **SEVERITY** | **Medium** (holds) |
| **LIVE IMPACT** | **Conditional** — needs non-empty `operatorFeeChangeRequests` with `beginTime > UPGRADE_TIMESTAMP` |
| **Immunefi impact** | Griefing; temporary fund pressure via liquidations |
| **Asset** | SSV Network proxy `0xDD9B…a4E1` |

### Source facts (confirmed)

| Claim | Code |
|-------|------|
| Declare enforces `FeeExceedsIncreaseLimit` | `declareOperatorFee` L131–133 |
| Execute does **not** re-check increase limit | `executeOperatorFee` L146–175 — only NoFeeDeclared, legacy timestamp, window, FeeTooHigh/Low |
| Legacy guard is only `beginTime <= UPGRADE_TIMESTAMP` | L154–156 |
| Absolute min/max still clamp | L165–166 |
| Fee word written as PackedETH | L170 |

### PoC facts (4/4)

| Test | Proves |
|------|--------|
| Guard works for `beginTime <= upgrade` | Reverts `LegacyOperatorFeeDeclarationInvalid` |
| Guard miss `beginTime > upgrade` | Execute succeeds; `ethFee` updated |
| Increase-limit bypass | Declare rejects 5×; mock request + execute accepts |
| Worst case min→max | ~**43,022×** jump (`MAXIMUM / MINIMAL`) |

### Harness vs production

- PoC uses **`mockSetOperatorFeeChangeRequest`** on `SSVOperatorsHarness` — **upstream** harness (`contracts/test/harness/SSVOperatorsHarness.sol`), not audit-only code.
- Models in-flight / residual storage requests that pass the weak timestamp guard without going through post-upgrade declare checks.
- Pure post-upgrade `declare` → wait → `execute` still enforces increase limit at **declare** time; the defect is **execute-side incompleteness** + upgrade residual.

### Severity rationale (Medium, not High/Critical)

| Keep Medium | Not High/Critical |
|-------------|-------------------|
| Operator owner unprivileged vs DAO | Absolute fee caps remain (no unbounded mint) |
| Max band activation + liquidation cascade is material | Needs pending request population |
| Maps to griefing / temp pressure | Not free principal mint |

**Pre-submit:** scan mainnet pending fee requests. Empty map → demote *live* risk, not the code defect.

### Confidence gaps (honest)

1. Live pending map not proven empty/non-empty in this pass.  
2. PoC injects request via mock (correct for residual modeling; not a pure declare→execute post-upgrade path for the 5×/max cases).

---

## SEC-SSV-03 — empty ETH remove zeros EB → undercharge

| Gate | Verdict |
|------|---------|
| **MECHANISM** | **100%** |
| **SEVERITY** | **Medium** (holds) |
| **LIVE IMPACT** | **Yes** on ETH path whenever oracle lag exists after empty+re-register |
| **Immunefi impact** | Griefing (theft of service / fee underpayment) |
| **Asset** | SSV Network proxy |
| **Known-issue risk** | Quantstamp **SSV-4** may be listed — check before submit |

### Source facts (confirmed)

| Claim | Code |
|-------|------|
| ETH empty remove zeros remaining EB | `SSVValidators` VERSION_ETH: L209–223 `ebSnapshot.vUnits = 0` |
| Re-register only bumps if `vUnits > 0` | Registration block L137–141 |
| Implicit baseline when vUnits==0 | `ClusterLib.getVUnits` → `validatorCount × BPS` (32 ETH/val) |
| Burn + liquidatable use `getVUnits` | `updateBalanceWithEB`, `isLiquidatableWithEB` |

### PoC facts (5/5)

| Test | Proves |
|------|--------|
| Empty remove clears explicit EB | Production `updateClusterBalance` then bulkRemove → vUnits=0 |
| Re-register stays implicit | vUnits still 0 after re-reg |
| Fee undercharge vs preserved EB | High-EB burn > post-reset burn (~4× at 128 ETH) |
| MAX_EB worst case | **~64×** (2048/32) undercharge |
| Softer liq threshold | Liquidation uses low implicit vUnits after reset |

### Harness vs production

- Uses **production** `updateClusterBalance` + `mockSetEBRoot` (upstream harness) for roots — **not** mock-only vUnits for the EB reset path (avoids SEC-SSV-03 false accounting).
- Operator fee constant `10_000_000_000n` is harness ETH fee (precision-safe).

### Severity rationale (Medium)

| Keep Medium | Not High |
|-------------|----------|
| Unprivileged cluster owner | Theft of **service** (operator/network fees), not principal mint |
| Dual effect: underpay + softer liq | Window limited by oracle cadence |
| Worst-case 64× is material grief | Team may have accepted as SSV-4 |

### Confidence gaps (honest)

1. Immunefi known-issue exclusion for SSV-4.  
2. Mainnet `minBlocksBetweenUpdates=0` shortens restore window once leaf is committed.  
3. Ops cost of empty+re-register (share/PK churn).

### Opposite of SEC-SSV-05

| | SEC-SSV-03 | SEC-SSV-05 |
|--|------------|------------|
| Version | **ETH** empty remove | **SSV** empty remove |
| EB after empty | **Zeroed** | **Sticky** |
| Impact | Fee **undercharge** | Phantom unit **over-credit** |
| Severity | Medium | High |

---

## Shared checks (both Mediums)

| Check | 01 | 03 |
|-------|----|----|
| In-scope Smart Contract proxy | Yes | Yes |
| Unprivileged attacker | Operator owner | Cluster owner |
| Admin-only? | No | No |
| Out-of-scope “oracle bad data”? | N/A | No — bug is remove/register EB reset; oracle lag is window only |
| Reproducer verified | 4/4 | 5/5 |
| Form packs | `SEC-SSV-01-immunefi-form-*.md` | `SEC-SSV-03-immunefi-form-*.md` |

---

## PoC gists (secret)

| ID | Gist | Contents (after cleanup) |
|----|------|---------------------------|
| 01 | https://gist.github.com/buger/871baf4cb5bdda361ab29d5edc8872f6 | README + test only |
| 03 | https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8 | README + test only |

KI YAML and full reports stay in-repo only (not on gists).

---

## Final statement

| ID | Ship as | Mechanism | Main caveat |
|----|---------|-----------|-------------|
| **SEC-SSV-01** | Medium | **100%** | Live pending fee map |
| **SEC-SSV-03** | Medium | **100%** | SSV-4 known-issue list |
| **SEC-SSV-05** | High | **100%** | SSV migration population |

Both Mediums remain valid, in-scope, test-backed findings under the same validation standard as the High.
