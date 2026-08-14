# SEC-SSV-01 mainnet forensics (Blockscout API)

**Date:** 2026-07-22  
**Data source:** Blockscout `getLogs` (API key via env `BS_API_KEY` / `.env`, **not** committed)  
**Proxy:** `0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1`  
**From block:** 24919770 (upgrade region)  
**UPGRADE_TIMESTAMP:** 1776672000

---

## 1. Certainty stack (combined)

| Layer | Result |
|-------|--------|
| Full storage scan ops 1…2300 | **15** declared; **0** open execute windows now |
| Blockscout events post-upgrade | **131** executes, **4** declare logs, **2** cancels, **335** migrates |
| Op 695 forensics | See below |
| Lab PoC | Still **Medium**, 4/4 green |

Machine JSON:

- `docs/audit/freeze/top10-evidence/sec-ssv-01-live-fee-scan.json`
- `docs/audit/freeze/top10-evidence/sec-ssv-01-event-history.json`
- `docs/audit/freeze/top10-evidence/sec-ssv-05-migrate-population.json`

---

## 2. Operator 695 deep dive (only pass-guard storage row)

| Item | Value |
|------|--------|
| Owner | `0x3e1Fb84dB94e326887aB9c6BeDaF5060924C39f8` |
| Current live fee | **1_778_800_000** |
| Declared (storage) | **1_950_000_000** |
| Storage window | begin **2026-06-21** → end **2026-06-28** (**expired**, unexecuted) |
| Increase limit | 1000 (10%) |
| Max allowed from current | `(1778800000 * 11000 + 9999) / 10000` = **1_956_680_000** |
| Declared vs limit | **1_950_000_000 ≤ max → within normal declare limit** |

### Timeline (events)

| Time | Tx | What |
|------|-----|------|
| 2026-04-27 | `0xe43ef04…` | Calldata = **`declareOperatorFee(695, 1950000000)`**. Receipt logs both `OperatorFeeExecuted` (fee **1778800000**) and `OperatorFeeDeclared` (fee **1950000000**) — same tx (unusual; treat Declared as authoritative for intent). |
| 2026-06-07 | `0x29e10f2…` | Second **declare** (storage still holds this request’s window Jun 21–28). |
| After 2026-06-28 | — | Window expired; **no `OperatorFeeExecuted`** for that request. |

### SEC-SSV-01 relevance of op 695

- The **open storage residual was a normal ~9.6% fee increase**, **not** a min→max / increase-limit bypass.
- Even if execute had been called inside the window, it would **not** demonstrate the worst-case SEC-SSV-01 (bypass of `FeeExceedsIncreaseLimit`).
- **Live-now:** cannot execute (window closed).

---

## 3. Post-upgrade fee executes (population)

- **131** `OperatorFeeExecuted` events after upgrade block filter.
- **114** unique operators.
- Events alone **cannot** prove increase-limit bypass without reconstructing fee-before vs fee-after vs 10% cap for each tx (not done for all 131; optional future forensics).

---

## 4. SEC-SSV-05 migrate population

| Metric | Value |
|--------|------:|
| `ClusterMigratedToETH` | **335** |
| Decoded `ethDeposited == 0` | **0** |

Empty sticky migrate (`value:0`) not observed in this log set; High **lab** path unchanged.

---

## 5. Bottom line (what to say in a report)

| Claim | Status |
|-------|--------|
| Bug exists in code | **Yes** |
| Exercisable in pen-test / Hardhat | **Yes** |
| Open mainnet pending request executable **now** | **No** (full id scan) |
| Evidence of **successful** increase-limit bypass on mainnet | **Not established** (op 695 residual was within 10%) |
| Residual risk going forward | New requests that **skip declare** / wrong packing / straddle path only |

**Immunefi posture:** keep **Medium** on mechanism + PoC; **do not** claim active live exploitation at pin without fee-delta forensics proving a bypass execute.
