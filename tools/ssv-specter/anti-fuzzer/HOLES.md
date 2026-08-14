# Anti-fuzzer structural holes (≤5)

**Policy (TARE port):** Green Specter / pen-test grammar ≠ “all SSV surfaces safe.”  
It only covers the **declared** sticky / campaign / shadow grammar. Document ≤5 holes the main walker cannot enter by design; force specialized suites for each.

| Field | Meaning |
|-------|---------|
| `id` | Stable hole id |
| `description` | Unreachable surface |
| `why_invisible` | Why harness/grammar misses it |
| `forced_suite` | Specialized test/campaign that **must** cover the hole |
| `reopen_if` | When to re-expand grammar or re-audit |

Source of truth: [`holes.ts`](./holes.ts) · map: [`forced-suites.ts`](./forced-suites.ts)

Validation: `test/pentest/validation/anti-fuzzer-holes.test.ts`  
(assert length 1–5, forced_suite file exists, `reopen_if` non-empty)

---

## Hole index

### H1 — `H1_COMMIT_ROOT_FULL_NETWORK`

**Description:** Full SSVNetwork `commitRoot` under harness-only worlds (strict oracle path).

**Why invisible:** `ClustersWorld` / `DaoWorld` expose `mockSetEBRoot` / `mockSetOracle` only. Under `SPECTER_STRICT=1`, oracle handlers refuse mock shortcuts and skip unless the world has full SSVNetwork (`replaceOracle` + `stake` + `commitRoot`). Sticky grammar never spins multi-oracle weighted quorum on production modules.

**Forced suite:** `test/integration/SSVNetwork/commitRootUpdateClusterBalance.test.ts`

**Reopen if:** Harness gains a real full-network fixture used under SPECTER_STRICT without skipping, or campaign 04 stops exercising production commitRoot/EB proofs.

---

### H2 — `H2_MAINNET_FORK_FEE_DUST`

**Description:** Mainnet fork multi-block fee dust accumulation across many operators.

**Why invisible:** Local harnesses zero `ethNetworkFee`, use short mine windows, and cap composition cells. They never accumulate packed ETH fee dust across dozens of operators × thousands of blocks against live mainnet packing/rounding residues.

**Forced suite:** `test/forked/v2.0.0/fullIntegrationForked.test.ts`  
(Requires `MAINNET_RPC_URL` — not PR-fast; specialized/fork job.)

**Reopen if:** Mainnet fee params or packing scales change, operator distribution shifts materially, or a non-fork multi-op dust lattice claims mainnet equivalence.

---

### H3 — `H3_PRE_UPGRADE_FEE_REQUEST_SPAN`

**Description:** Pre-upgrade `OperatorFeeChangeRequest` spanning live `UPGRADE_TIMESTAMP` (SEC-SSV-01).

**Why invisible:** Default pen-test operator worlds start post-v2 with empty fee-request maps. SEC-SSV-01 needs a time-travel fixture: past `UPGRADE_TIMESTAMP`, inject request with `approvalBeginTime > UPGRADE_TIMESTAMP`, warp into the execute window. Random/sticky grammar never builds that storage shape.

**Forced suite:** `test/pentest/campaigns/06-ki-regression.campaign.test.ts`  
(Also: `test/integration/audit/sec-ssv-01-upgrade-fee-guard.test.ts`)

**Reopen if:** SEC-SSV-01 residual closes, upgrade initializer clears pending requests on all live nets, or mainnet pending map is empty and the KI is archived.

---

### H4 — `H4_CROSS_CLUSTER_ETH_VUNITS_LEAK`

**Description:** Cross-cluster shared operator `ethVUnits` leakage under concurrent owners at scale.

**Why invisible:** Default world is one owner × one operator set. Shared-operator multi-cluster physics (two owners, concurrent EB/remove/migrate on the same `operatorIds`) is only lightly sampled in contaminated fixtures — not at scale concurrent ownership churn.

**Forced suite:** `test/pentest/campaigns/07-contaminated.campaign.test.ts`  
(`createSharedOperatorMultiClusterWorld`)

**Reopen if:** Contaminated `shared_operator_multi` world is removed, multi-owner concurrent EB/remove/migrate scale tests drop, or operator `ethVUnits` accounting is rewritten without dual-owner regression.

---

### H5 — `H5_CSSV_TRANSFER_HOOK_REENTRANCY`

**Description:** cSSV transfer-hook reentrancy mid-reward with real `CSSVToken` production path.

**Why invisible:** Staking pen-test fixtures often use `MockCSSV` or settle rewards without a hostile ERC-20 receiver. Production `CSSVToken` `onCSSVTransfer` settles `accEthPerShare` mid-transfer; generic grammar does not compose `claimEthRewards` × transfer × reenter on the production path.

**Forced suite:** `test/integration/SSVNetwork/staking.test.ts`

**Reopen if:** `CSSVToken` / `onCSSVTransfer` semantics change, staking drops transfer settlement, or the production-path reentrancy suite is retired.

---

## CI tiering

| Tier | Command | Includes holes? |
|------|---------|-----------------|
| **fast** | `npm run test:pentest:fast` | Validation of this index + CX library + sticky + campaigns 06–08 (H3/H4 forced in-process). H1/H2/H5 specialized paths are **indexed**; H1/H5 via integration jobs, H2 via fork job. |
| **full pen-test** | `npm run test:pentest` | All campaigns + validation (still not fork) |
| **fork** | `npm run test-forked` | H2 forced suite |

## False-green rule

> Domain-fuzzer / Specter green only certifies the **declared grammar**.  
> If a hole’s forced suite is red or missing, do **not** claim full protocol coverage.

## Cap

Do **not** expand beyond **5** holes. If a new unreachable class appears, **retire** an obsolete hole or force a specialized suite without growing the index.
