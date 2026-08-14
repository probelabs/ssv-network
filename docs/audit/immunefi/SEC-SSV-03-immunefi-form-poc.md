# SEC-SSV-03 — Immunefi form: Proof of Concept

Paste the section below into the Immunefi **3. Proof of Concept** field (or attach the test file and keep the steps in the form).

---

## Proof of Concept (runnable)

### PoC package (secret gist)

https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8

Contents:

- `README.md` — setup / copy / run instructions
- `sec-ssv-03-eb-reset-fee-undercharge.test.ts` — Hardhat integration suite (**6 tests**)

No custom harness contracts are required. `mockSetEBRoot` (tests 1–5 only) lives in upstream `contracts/test/harness/SSVClustersHarness.sol`. Test 6 uses full `SSVNetwork` + real oracle `commitRoot`.

### Environment

- Repo: https://github.com/ssvlabs/ssv-network
- Tag/commit: `v2.0.0` (or the mainnet v2 commit under review)
- Node + `npm ci` as per project README
- Hardhat (project default)

### Steps to reproduce

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0
npm ci

mkdir -p test/integration/audit
# Download sec-ssv-03-eb-reset-fee-undercharge.test.ts from the gist, then:
cp /path/to/sec-ssv-03-eb-reset-fee-undercharge.test.ts \
   test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts

npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts
```

### Expected result

**6 passing** tests.

| # | Test | What it shows |
|---|------|----------------|
| 1 | Empty remove clears explicit EB | Production EB path zeros snapshot |
| 2 | Re-register stays implicit | `vUnits` remains 0 after re-reg |
| 3 | Fee undercharge vs preserved EB | High-EB burn &gt; post-reset burn (~4× at 128 ETH) |
| 4 | MAX_EB worst case | **~64×** undercharge (2048 vs 32) |
| 5 | Softer liquidation threshold | Same low `getVUnits` feeds liq math |
| 6 | **PRODUCTION E2E** | Full proxy + real oracle quorum + production `updateClusterBalance` → empty/re-reg undercharge on a second cluster owner |

### Notes

- Unprivileged **cluster owner** path only.
- Losers: operators + network fee recipients (theft of service), not free principal mint.
- **Check program known-issue list for Quantstamp SSV-4** before claiming novelty.
- Opposite surface from SEC-SSV-05 (SSV sticky EB → phantom over-credit).

---

## Short one-liner (if the form box is tiny)

```text
Runnable Hardhat PoC (6 tests): https://gist.github.com/buger/67fc128c123c270c823bec4fa6d690c8 — copy test to test/integration/audit/ on ssv-network@v2.0.0, then: npx hardhat test test/integration/audit/sec-ssv-03-eb-reset-fee-undercharge.test.ts (expect 6 passing). Includes PRODUCTION E2E with real oracle root + empty/re-reg undercharge.
```

---

## Form tips

| Do | Don’t |
|----|--------|
| Link the **secret gist** | Rely only on “see attached” with no steps |
| Give **copy path** + **one hardhat command** | Assume triage knows your local layout |
| State **6 passing** + what test 6 proves | Claim Critical principal theft |
| Mention **SSV-4 known-list check** | Hide team-accepted residual risk |
