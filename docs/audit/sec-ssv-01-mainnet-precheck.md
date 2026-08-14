# SEC-SSV-01 mainnet precheck — **certainty report**

**Date:** 2026-07-22  
**RPC:** `https://ethereum.publicnode.com`  
**Views:** `0xafE830B6Ee262ba11cce5F32fDCd760FFE6a66e4`  
**Proxy:** `0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1`  
**UPGRADE_TIMESTAMP:** `1776672000` (2026-04-20 08:00:00 UTC)

## Certainty claim

| Claim | Status |
|-------|--------|
| Code bug real (guard miss + no increase recheck on execute) | **YES** — Hardhat 4/4 |
| Full operator id space scanned for **currently stored** declarations | **YES** — ids **1…2300** (max owner id ≈ **2287** via binary search) |
| Any declaration **executable right now** under SEC-SSV-01 path | **NO** |

Machine report:  
`docs/audit/freeze/top10-evidence/sec-ssv-01-live-fee-scan.json`  
`tools/ssv-specter/reports/sec-ssv-01-live-fee-scan.json`

Pen-test scanner (Specter mainnet tool):  
`tools/ssv-specter/mainnet/fee-request-live-scan.ts`

---

## What “exercisable” means (two layers)

### A) Code / lab (always true)

```text
Inject request with beginTime > UPGRADE_TIMESTAMP
→ executeOperatorFee succeeds without FeeExceedsIncreaseLimit
```

Hardhat suite: `test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts`

### B) Mainnet **live** right now

Needs a **storage** request with:

1. `isFeeDeclared == true`
2. `approvalBeginTime > UPGRADE_TIMESTAMP`  (passes incomplete guard)
3. `now ∈ [begin, end]`

**Full scan result:** (2) holds for **1** operator only; (3) fails for that one (window over).

So:

- **Not** “impossible forever.”  
- **Is** “**not currently open** on every operator id that exists.”  
- **Is** “bug still real in code; **cannot** be exercised against mainnet state **as of this pin** via a pending declaration we can see.”

---

## Full scan results (1…2300)

| Metric | Value |
|--------|------:|
| Declared (`isFeeDeclared=true`) | **15** |
| `begin ≤ UPGRADE` → **blocked** by guard | **14** |
| `begin > UPGRADE` (pass-guard) | **1** (op **695**) |
| Pass-guard **and** open window **now** | **0** |

### Only pass-guard row

| Field | Op 695 |
|-------|--------|
| fee (unpacked view) | 1950000000 |
| begin | 2026-06-21T16:29:59Z |
| end | 2026-06-28T16:29:59Z |
| class at pin (~2026-07-22) | **pass_guard_expired** |

During **2026-06-21 → 2026-06-28**, op 695 was in the **pass-guard + open window** class (historical live residual). Whether anyone called `executeOperatorFee` then is **not** proven (event logs need archive RPC).

---

## Limits (honest)

| Limit | Impact |
|-------|--------|
| No full `OperatorFeeDeclared` history (publicnode archive/rate limit) | Cannot list every past declaration that was cleared by execute/cancel |
| Scan is **current storage** only | Cleared requests leave no `getOperatorDeclaredFee` row |
| Operators > 2300 | Binary search found no owner at 4096; max owner ≤ 2287 — covered |

To prove historical exploit **happened**: need archive `eth_getLogs` for `OperatorFeeExecuted` / `OperatorFeeDeclared` after upgrade (paid RPC).

---

## Method (reproducible)

```bash
# 1) Max operator id with non-zero owner
# binary search getOperatorById → ~2287

# 2) Every id 1..2300
export MAINNET_RPC=https://ethereum.publicnode.com
export VIEWS=0xafE830B6Ee262ba11cce5F32fDCd760FFE6a66e4
seq 1 2300 | xargs -P 40 -I{} cast call $VIEWS \
  "getOperatorDeclaredFee(uint64)(bool,uint256,uint64,uint64)" {} --rpc-url $MAINNET_RPC

# 3) Classify vs UPGRADE_TIMESTAMP=1776672000 and cast block timestamp
```

Or:

```bash
MAINNET_RPC_URL=https://ethereum.publicnode.com MAX_OPERATOR_ID=2300 \
  npx tsx tools/ssv-specter/mainnet/fee-request-live-scan.ts
```

---

## Event history (Blockscout)

| Metric | Value |
|--------|-------|
| `OperatorFeeExecuted` since upgrade | **131** |
| Op **695** execute | **Yes** once ~2026-04-27 (post-upgrade) |
| Op **695** second declare window Jun 21–28 | **No execute** → expired unexecuted |
| JSON | `docs/audit/freeze/top10-evidence/sec-ssv-01-event-history.json` |

## Verdict for Immunefi / freeze

| Dimension | Grade |
|-----------|--------|
| **Code severity** | Medium (unchanged) |
| **Live residual now** | **Closed** — full storage scan + events |
| **Live residual historically** | Op 695 had an open pass-guard window that **expired without execute**; earlier post-upgrade execute exists (may be legitimate declare→execute) |

**Do not claim:** “mainnet is being drained via SEC-SSV-01 today.”  
**Do claim:** “execute path still has incomplete guard; PoC green; no open pending request in full id space at pin; historical window on op 695 went unused.”
