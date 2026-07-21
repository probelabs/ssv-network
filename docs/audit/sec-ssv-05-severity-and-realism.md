# SEC-SSV-05 — Why High (not Critical) + real-world operator model

## 1. Why not Critical?

### Immunefi SSV impact classes (program scope)

| Severity | In-scope impact (SSV Network Immunefi) |
|----------|----------------------------------------|
| **Critical** | Direct theft of any user funds **other than unclaimed yield** |
| **Critical** | Permanent freezing of funds |
| **Critical** | Protocol insolvency |
| **High** | **Theft of unclaimed yield** |
| **High** | Permanent freezing of unclaimed yield |
| **High** | Temporary freezing of funds |
| **Medium** | Griefing (no profit motive), … |

Source: [SSV Network Immunefi scope](https://immunefi.com/bug-bounty/ssvnetwork/scope/).

### What the bug *is* economically

| Layer | What happens |
|-------|----------------|
| Accounting | Phantom `operatorEthVUnits` / `daoTotalEthVUnits` inflate **operator earnings** and network-fee claimables |
| Cash-out path | `withdrawAllOperatorEarnings` / `claimEthRewards` — **fee / yield withdraw APIs** |
| Physical ETH | Fungible proxy balance = cluster deposits + fee float (undifferentiated) |

So the **primary attack surface is yield-shaped** (fee accrual → withdraw), even though the **backing ETH can be other users’ collateral**.

### Why we **file High**, not Critical

| Reason | Detail |
|--------|--------|
| **1. Immunefi “other than unclaimed yield”** | Critical excludes pure yield theft. The *privileged* claim path is operator/network **earnings**, which the program lists under **High — theft of unclaimed yield**. |
| **2. No direct steal of a victim’s `cluster.balance`** | Attacker does not call `withdraw` on the victim’s cluster or rewrite their balance field. Victim’s on-chain cluster accounting can still show a deposit while free ETH is gone. |
| **3. Not one-shot full TVL** | Drain rate ≈ `fee × phantomVUnits / BPS` per block per operator — continuous, capacity-bounded (`validatorsPerOperatorLimit`, MAX_EB, fee caps), not “one tx empties the proxy.” |
| **4. Preconditions (bounded population)** | Needs legacy **SSV** cluster + sticky explicit EB + empty remove + migrate. Pure post-upgrade ETH-native clusters are out of this path. |
| **5. Freezing is temporary / operational** | Exhausted float → `ETHTransferFailed` on claims/withdraws; deposits/accounting may still exist; recovery is possible if more ETH is deposited or accounting is fixed — closer to **High temporary freeze** than **Critical permanent freeze** without a hardfork story. |

### When a **Critical** upgrade is defensible

Argue Critical **only if** you commit to one of these and prove it with a mainnet-shaped PoC:

| Critical impact | PoC bar |
|-----------------|---------|
| **Direct theft of user funds (principal)** | Show victim’s *deposit* ETH leaves the proxy to the attacker, and frame it as collateral theft — not “operator got paid fees.” Strong if victim cannot recover principal and books still show owed ETH. |
| **Protocol insolvency** | Show Σ claimables (operator + network + withdrawable cluster) **>** contract ETH after a realistic attack window, with no honest liquidator/admin fix short of insolvency. |
| **Permanent freeze** | Show users permanently cannot access principal without a hardfork / upgrade that is not already in the governance path. |

**Our stance:** mechanism is solid; **default Immunefi packaging is High** (theft of unclaimed yield + optional temporary freeze of claims). Critical is a **negotiable upsell** if triage accepts “fungible deposit drain = principal theft / insolvency.” Do not overclaim Critical without that framing + PoC.

```
  Immunefi Critical  ←—— principal / permanent freeze / full insolvency
         ↑
         |  (borderline: fungible pool is deposits + yield)
         |
  SEC-SSV-05 filed → High  ←—— earnings API + gradual + preconditions
         |
         ↓
  Medium residual only if Scenario B (no attacker-owned ops)
```

---

## 2. Does Scenario A hold in real SSV architecture?

**Yes.** Self-owned operators + private cluster is a **first-class, documented product path**, not a lab-only assumption.

### On-chain (this repo)

| Fact | Where |
|------|--------|
| Anyone can `registerOperator(pk, fee, setPrivate)` | `SSVOperators.sol`; SPEC “Anyone” ACL |
| Private operators + whitelist | `docs/operators.md`, OperatorLib whitelist checks |
| Cluster owner chooses `operatorIds` | Registration / migrate keyed by owner + operator set |
| Shared ETH on the network proxy | All cluster deposits and operator ETH payouts hit the same contract |

### Product / docs (public SSV)

| Fact | Source |
|------|--------|
| Permissionless operators and stakers since full launch (Dec 2023) | [SSV blog — 1M ETH secured](https://ssv.network/blog/ssv-network-secures-1-million-staked-eth-with-dvt) |
| Solo stakers **may run their own operators** (optional), including **full self-cluster (≥4 nodes)** | [SSV docs — Solo stakers / Setup Operators](https://docs.ssv.network/stakers/solo-stakers/) |
| Private cluster: mark operators private + whitelist own wallet | Same solo-staker guide |
| Public marketplace of 700+ operators coexists with self-ops | SSV explorer / free-market operator narrative |
| Lido/CSM-style integrations often use curated ops — **orthogonal**; does not remove permissionless self-registration | Lido Simple DVT writeups |

### Off-chain vs on-chain for the *attack*

| Concern | Matters for exploit? |
|---------|----------------------|
| Must attacker run real EL/CL/SSV nodes? | **No** for fee accounting. On-chain registration + fee withdraw is enough. |
| Must cluster perform real consensus duties? | **No** for this bug. Sticky EB + empty remove + migrate is contract-level. |
| Will honest market operators join an attacker cluster? | **Irrelevant** for Scenario A — attacker uses **own** private ops. |
| Do real users put ETH in the same proxy? | **Yes** — all protocol ETH clusters deposit to the network contract. |

So the operator model used for **High** is **realistic**:

1. Attacker registers 4 private operators and whitelists themselves (supported path).  
2. Attacker owns a **legacy SSV** cluster on that set with sticky EB (migration-era population — **check live remaining SSV clusters** for likelihood).  
3. Empty remove + `migrateClusterToETH{0}` + withdraw earnings.  
4. ETH leaves the shared proxy that also holds **other** users’ deposits.

### What *does* weaken live likelihood (not mechanism)

| Factor | Effect |
|--------|--------|
| Few remaining unmigrated SSV clusters with high EB | Fewer entry points |
| Oracle never wrote sticky EB on that SSV cluster | Sticky units may be 0 → no phantom deviation on empty migrate |
| Empty migrate is rare / monitored | Operational detection |
| Low free ETH float | Caps how much can be withdrawn before `ETHTransferFailed` (still damages solvency) |

These change **likelihood / funds at risk**, not “can only work if operators are honest.”

---

## 3. Report wording (copy-paste)

**Severity:** High  

**Impact class:** Theft of unclaimed yield (operator/network fee claimables inflated by phantom vUnits); secondary temporary claim freezes when shared ETH float is exhausted.  

**Why not Critical:** Claim path is fee/yield withdraw; drain is rate-limited and preconditioned (SSV sticky EB + migrate); victim cluster balance fields are not directly rewritten. Critical (principal theft / protocol insolvency) is arguable if triage treats fungible deposit-backed payouts as direct fund theft — escalate only with that PoC framing.  

**Attacker model:** Permissionless `registerOperator` + self-owned private operator set + SSV cluster owner — matches official solo-staker / private-cluster architecture; victims need only share the same network contract ETH pool.
