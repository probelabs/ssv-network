# Worst-case severity analysis (SEC-SSV-01 / SEC-SSV-03 / SEC-SSV-05)

When rating findings, **start from the worst plausible mainnet-shaped
scenario**, then apply mitigations (time windows, known-issue lists, ops cost).

## SEC-SSV-01 — upgrade fee execute gap

| Dimension | Worst case | Cap / brake |
|-----------|------------|-------------|
| Who | Operator owner with pending request | Not protocol admin |
| Fee delta | **Min → absolute max** in one `executeOperatorFee` (~**43,000×** with current min/max constants) | Still clamped by `operatorMaxFee` / min |
| Mechanism | Mock/pending request + `beginTime > UPGRADE_TIMESTAMP`; **no** `FeeExceedsIncreaseLimit` on execute | Declare path still enforces increase limit |
| Multi-op | Many operators execute same block after upgrade | Depends on how many in-flight requests exist |
| User loss | Cluster burn spikes → **mass liquidations** of cluster ETH balances | Clusters can re-op set / withdraw if still solvent |
| Live mainnet | Requires **still-open** pre-upgrade declaration windows | `upgradeTimestamp` 2026-04-20; windows may be empty by 2026-07 |

**Immunefi framing:** Medium griefing / liquidation pressure — not Critical free mint.  
**If pending map is empty today:** demote live risk to Low residual for the *next* upgrade.

## SEC-SSV-03 — EB reset undercharge

| Dimension | Worst case | Cap / brake |
|-----------|------------|-------------|
| Who | **Cluster owner** (unprivileged vs DAO) | Ops cost of empty+re-register |
| Ratio | **MAX_EB 2048 / DEFAULT 32 = 64×** fee undercharge per validator | Oracle re-report + `updateClusterBalance` restores |
| Scale | Linear in validator count × operator fee sum × blocks of lag | Oracle cadence; third parties can push EB |
| Compound | `isLiquidatableWithEB` uses same `getVUnits` → **liquidation threshold also 64× softer** while real stake is max-EB | Once EB restored, thresholds jump |
| Repeatability | Cycle empty→register each lag window | Share/PK churn; operator refusal |
| Losers | Operators + network fee (ETH revenue) | Not cluster principal mint |

**Immunefi framing:** Medium theft of service / griefing. Check program known issues (**SSV-4**).  
**Do not** rate High/Critical unless a principal-drain path is proven.

## SEC-SSV-05 — SSV sticky EB → phantom vUnits on migrate

| Dimension | Worst case (Scenario A — filed) | Cap / brake |
|-----------|----------------------------------|-------------|
| Who | Attacker **registers own operators** + owns SSV cluster on that set | `registerOperator` is public — not “assume honesty” |
| Scale | **MAX_EB 2048** → `vUnits = N × 640_000` sticky after empty SSV remove | N ≤ validatorsPerOperatorLimit (3000) |
| Mechanism | SSV remove ignores EB; migrate `vc==0` injects full deviation; `msg.value:0` OK | SSV→ETH migration surface only |
| Duration | Permanent until owner self-liquidate; no third-party liq at `vc==0` | Owner cleanup only |
| User loss | Attacker withdraw drains **shared ETH** (any other cluster’s deposits) | Pool exhaust → `ETHTransferFailed` |
| Live mainnet | Unmigrated SSV clusters with explicit EB | Pure ETH-native clusters N/A |

**Immunefi framing:** **High** on Scenario A (self-owned operators → shared-pool theft).  
**Residual only:** Scenario B (third-party operators get windfall) is Medium-class grief — **not** the filed rating. See `docs/audit/sec-ssv-05-attacker-models.md`.

## Decision checklist (use for every new finding)

1. **Who can trigger without admin?**  
2. **What is the maximum economic delta** (constants, caps, not average case)?  
3. **Is there a second-order effect** (liquidation, insolvency pool, DoS)?  
4. **How long can it last** (oracle lag, cooldown, one-shot migration)?  
5. **Who loses principal vs revenue vs availability?**  
6. **What already mitigates** (bounds, known-issue, empty live set)?  

Only after (1)–(6) pick Low / Medium / High — never rate from the happy path alone.
