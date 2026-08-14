# Hunt continuation — all ideas exercised (2026-07-22)

**Stance:** No bad idea; product code not “fixed”; document certainty + nulls.

---

## 1. SEC-SSV-01 live certainty (full + events)

### Storage (complete operator id space)

| Item | Result |
|------|--------|
| Max owner id | ~2287 |
| Scanned | **1…2300** |
| Declared now | **15** |
| Open execute window now | **0** |
| Pass-guard expired | **1** (op 695) |

JSON: `docs/audit/freeze/top10-evidence/sec-ssv-01-live-fee-scan.json`

### Event history (Blockscout `getLogs` from upgrade block 24919770)

| Event | Count (page-complete) |
|-------|----------------------:|
| `OperatorFeeExecuted` | **131** |
| `OperatorFeeDeclared` | **4** (returned; storage has 15 → many pre-upgrade or truncated topic set) |
| `ClusterMigratedToETH` | **335** |

**Op 695:**

| Event | When |
|-------|------|
| Declare + execute same day window | ~2026-04-27 (`ts=1777299467`) — **after** upgrade |
| Second declare | ~2026-06-07 (`ts=1780849799`) → window **2026-06-21…06-28** |
| Execute of second declare | **None** in logs |

**Interpretation:**

- **Code bug still real** (lab PoC).
- **Live-now:** no pending open pass-guard request.
- **Historical:** op 695 had a post-upgrade open window that **expired without execute** of the second request. First post-upgrade execute may be normal declare→execute (cannot prove increase-limit bypass from events alone without pre/post fee magnitudes).
- **131 executes after upgrade** do not by themselves prove SEC-SSV-01 exploitation (most are legitimate).

---

## 2. SEC-SSV-05 population (migrate surface)

| Metric | Value |
|--------|-------|
| `ClusterMigratedToETH` since upgrade | **335** |
| First | 2026-04-20 |
| Last (log pin) | 2026-07-22 |
| `ethDeposited == 0` (empty sticky path signature) | **0 / 335** |

**Interpretation:** Migration surface is **heavily used**. Observed migrates all carried **nonzero ETH deposit** — does **not** prove no empty sticky migrates ever (event decoding assumes first word = ethDeposited; if ABI packing differs, re-check). Sticky empty + value:0 remains the **High** lab path; live empty-path population not evidenced in this event set.

JSON: `docs/audit/freeze/top10-evidence/sec-ssv-05-migrate-population.json`

---

## 3. Kill-blind cold paths

| Surface | Result |
|---------|--------|
| removeOperator + live validators | **SSV-5 design residual** — not novel Med+ |
| operatorsPKs immortal | Info self-grief |
| BUG-4 double deviation | **Fixed** + unit regression |
| bulkRegister shares length | Length-only; content off-chain |
| Dual book both maps | Unreachable write path |
| commitRoot mid-replace | AlreadyVoted; OOS_TRUST |
| Liquidated withdraw / liquidateSSV | Design residual pull |
| Whitelist race | APPROVAL_CLASS |

Tests: `test/pentest/hunt/cold-path-killblind.test.ts` (6 passing)  
Subagent: **EXHAUSTED_NULL**

---

## 4. Pen-test / Specter tools added

| Tool | Path |
|------|------|
| Fee request live scan | `tools/ssv-specter/mainnet/fee-request-live-scan.ts` |
| Migrate population scan | `tools/ssv-specter/mainnet/migrate-population-scan.ts` |
| Cold-path hunt tests | `test/pentest/hunt/cold-path-killblind.test.ts` |

---

## 5. Other ideas exercised (brief)

| Idea | Outcome |
|------|---------|
| Archive logs via publicnode | Rate/archive limited |
| Blockscout getLogs | **Worked** for exec/decl/migrate |
| Etherscan V1 | Deprecated |
| Full fee storage scan | **Done** |
| Op 695 increase-limit forensics | Need pre-execute fee + declare fee comparison (partial: second request never executed) |
| Sticky SSV cluster enumeration on-chain | No public index of all cluster hashes without full log of ValidatorAdded |

---

## 6. Ideas still possible (diminishing returns)

1. **Decode every post-upgrade fee execute** vs prior fee + increase limit (heavy forensics).  
2. **Sticky EB** via `ClusterBalanceUpdated` / SSV register logs (large).  
3. **Paid archive RPC** for complete pre-upgrade declare history.  
4. **Fork mainnet** Hardhat: pick real op 695 storage and try execute (will fail — window closed).  
5. **Echidna** on packing only (unlikely new Med+).

---

## Bottom line

| Product KI | Code | Live-now |
|------------|------|----------|
| SEC-SSV-01 | Medium real | **No open window** (full scan + events) |
| SEC-SSV-05 | High real | **335 migrates**; **0 zero-ETH migrates** in log set |
| SEC-SSV-03 | Medium real | Lab + campaign only |
| New Med+ | — | **0** from all cold paths |

**Not out of microscopic forensics; out of strong new-root product ideas.**
