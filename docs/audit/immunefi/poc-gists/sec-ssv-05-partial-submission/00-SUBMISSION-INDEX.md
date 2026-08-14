**Secret gist:** https://gist.github.com/buger/6138879727eaefcaab3fa86ee3266a00

# SEC-SSV-05 PARTIAL — Secret submission package

**Title:** Incomplete #614 hotfix — SSV partial remove leaves sticky EB; migrate overstates operator/DAO vUnits on live modules

**Severity:** Medium (not High — empty path already fixed / prior knowledge)

**Not a refile** of the closed empty sticky High report.

---

## How to use this pack on Immunefi

1. **Description field** → paste `SEC-SSV-05-PARTIAL-immunefi-form-description.md`
2. **PoC field** → paste `SEC-SSV-05-PARTIAL-immunefi-form-poc.md` (and link this secret gist)
3. **Optional attach / longer write-up** → `SEC-SSV-05-PARTIAL-immunefi-report.md`
4. **Run PoC** → see `README.md`

---

## Files

| File | Use |
|------|-----|
| `00-SUBMISSION-INDEX.md` | This index |
| `SEC-SSV-05-PARTIAL-immunefi-report.md` | Full report |
| `SEC-SSV-05-PARTIAL-immunefi-form-description.md` | Immunefi description field |
| `SEC-SSV-05-PARTIAL-immunefi-form-poc.md` | Immunefi PoC field |
| `README.md` | PoC run instructions |
| `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` | Mechanism + ADHD gates + PRODUCTION E2E PARTIAL |
| `sec-ssv-05-partial-live-hotfix-bytecode.test.ts` | Live mainnet hotfix bytecode etch suite |
| `sec-ssv-05-partial-population.json` | Mainnet: **11** unmigrated SSV clusters vc≥2 |
| `sec-ssv-05-partial-economic-pin.json` | Honest economic bounds |
| `ADHD-partial-confidence.md` | ADHD honesty / confidence dial |
| `sec-ssv-05-partial-live-hotfix-verdict.md` | Live vs empty fix verdict |
| `create-secret-gist.sh` | Recreate secret gist (needs token with gist write) |

---

## How to run PoC

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0
npm ci

mkdir -p test/integration/audit
cp sec-ssv-05-sticky-eb-phantom-vunits.test.ts test/integration/audit/
cp sec-ssv-05-partial-live-hotfix-bytecode.test.ts test/integration/audit/

NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts
```

**Expected:** Suite A all green (ADHD CONTROL / CONTRAPOSITIVE / ECONOMIC + PRODUCTION E2E PARTIAL); Suite B **3 passing** (empty fixed on live code; PARTIAL still open ~2×).

---

## Differentiation from closed empty High

| Closed empty High | This residual |
|-------------------|---------------|
| `validatorCount == 0` | Remaining `validatorCount ≥ 1` |
| Fixed by PR #614 empty clear | **Still open** on live modules |
| Team prior knowledge | Incomplete-fix residual |

**Live modules:** Clusters `0x3611D36A7C052211D6f3B1a39326ad38A02832B4`, Validators `0x9122Fded65Ed6b562243efDC9E55ff0bEF5E7499`

**Population:** **11** unmigrated VERSION_SSV clusters with last-event vc≥2 (see JSON)

**Economics:** MAX 2×2048 leave-1, 4 ops, ~7d ≈ **0.023 ETH** committee excess @ default fee (honest pin JSON)

---

## Program

https://immunefi.com/bug-bounty/ssvnetwork/scope/
