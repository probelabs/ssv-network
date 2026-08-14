# SEC-SSV-05 PARTIAL — live hotfix bytecode verdict

**Date:** 2026-07-22  
**PoC:** `test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts`  
**Live modules etched:**  
- Clusters `0x3611D36A7C052211D6f3B1a39326ad38A02832B4`  
  codehash `0x2711afb1…2e90` (matches hotfix attestation)  
- Validators `0x9122Fded65Ed6b562243efDC9E55ff0bEF5E7499`  
  codehash `0x91b323fa…d2b1`

Method: legacy SSV setup → v2 upgrade → `hardhat_setCode` live runtime → production `updateClusterBalance` / remove / migrate / withdraw.

---

## Results (3/3 green)

| Case | Result |
|------|--------|
| **CONTROL empty** | Empty SSV remove **zeros** sticky; empty migrate → operator earnings **0** (hotfix works) |
| **PARTIAL 2×64 ETH** | After remove-one, EB snapshot stays **128**; migrate → **2.0×** effective vUnits vs honest scale; withdraw **~2.2×** honest floor over 50 blocks (extra block on withdraw) |
| **PARTIAL MAX 2×2048** | Sticky **4096** on vc=1; earnings **exactly 2.0×** honest max-for-one |

### Quantitative pin (PARTIAL 64 ETH/val)

| Metric | Value |
|--------|------:|
| Sticky vUnits | 40_000 |
| Overstated effective | 40_000 |
| Honest effective | 20_000 |
| Unit ratio | **2.00×** |
| Earnings view (50 blocks) | 391_336_000_000 wei |
| Withdrawn | 398_451_200_000 wei |
| Honest floor (50 blocks) | 177_880_000_000 wei |
| Excess / op / 50 blocks | ~220.6e9 wei (~0.00022 ETH) |

At default operator ETH fee, **per-operator** excess is small in absolute ETH for 50 blocks, but **linear in blocks × fee × overstated deviation**, and **× N operators** in the committee. MAX-EB geometry doubles the sticky base again (2 vals max vs 1 val max).

---

## Severity decision

| Path | Live post-hotfix | Disposition |
|------|------------------|-------------|
| **Empty sticky migrate** | **Fixed** | Demote live High for empty path; residual `R-sec-ssv-05-live-hotfix-empty` |
| **PARTIAL remove-one → migrate** | **Still present on live bytecode** | **Retain as SEC-SSV-05 same-root residual** — **not a new KI id** |

### Is PARTIAL still Medium-worthy?

**Mechanism:** Yes (100%) on live hotfix code — sticky not scaled on SSV partial remove; migrate injects full sticky − baseline as deviation.

**Impact class:**

| Keep ≥ Medium if… | Demote toward Low if… |
|--------------------|------------------------|
| Attacker controls private operator set + SSV cluster, can set high EB, partial-remove, migrate, earn overstated fees from shared pool | Requires remaining ≥1 validator + migrate + collateral for liquidatable check; not free empty path |
| Multi-op committee multiplies excess; long accrual windows | Absolute wei at default fees is modest per block |
| Same shared-pool drain class as original High (earnings from others’ float) | Hotfix removed the cleanest High (empty + value:0); PARTIAL needs more setup |

**Verdict for ship / Immunefi framing:**

- **Do not claim live High for empty path** (patched).  
- **PARTIAL remains real on live** → treat as **Medium residual of SEC-SSV-05** (fee overcharge / shared-pool earnings inflation), **not Critical**, **not a separate finding**.  
- Absolute default-fee numbers are **Low–Medium borderline**; **MAX-EB + long window + full committee** can still reach material Medium griefing / theft-of-yield.  
- **Do not invent SEC-SSV-06** for PARTIAL.

**Recommended one-liner for freeze:**

> Live hotfix kills empty sticky High; PARTIAL sticky-after-remove-one still yields ~2× (or sticky/honest) fee overcharge on live Clusters/Validators bytecode — keep under SEC-SSV-05 as Medium residual, ship_with_known_issue.

---

## Repro

```bash
NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts
# → 3 passing
```

Bytecode cache: `docs/audit/freeze/top10-evidence/live-bytecode/*.runtime.hex`
