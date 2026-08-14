# SEC-SSV-05 — Immunefi form: Proof of Concept

Paste the section below into the Immunefi **3. Proof of Concept** field (or attach the test file and keep the steps in the form).

---

## Proof of Concept (runnable)

### PoC package (secret gist)

https://gist.github.com/buger/2f845a13aea65a64c1dc35ba3e5d2bc3

Contents:

- `README.md` — setup / copy / run instructions
- `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` — Hardhat integration suite (8 tests)

No custom harness contracts are required. Mocks such as `mockSetClusterVUnits` live in upstream `contracts/test/harness/SSVClustersHarness.sol` (already in the ssv-network repo).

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
# Download sec-ssv-05-sticky-eb-phantom-vunits.test.ts from the gist, then:
cp /path/to/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
   test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts

npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts
```

### Expected result

**8 passing** tests.

| # | Test | What it shows |
|---|------|----------------|
| 1 | SSV bulkRemove leaves sticky `clusterEB.vUnits` | SSV empty-remove does not clear EB |
| 2 | Zero-value empty migrate accepted | `vc==0` not liquidatable → `msg.value=0` OK |
| 3 | Empty migrate injects full sticky vUnits | DAO + operator deviation increased |
| 4 | MAX_EB worst-case accrual | Phantom earnings scale without cluster collateral |
| 5 | CONFIDENCE shared-pool drain (harness withdraw) | Victim ETH leaves proxy to attacker |
| 6 | **PRODUCTION E2E empty** | Pre-v2 → upgrade → real EB root → empty + migrate{0} → distinct-op victim → production withdraw |
| 7 | PARTIAL harness | remove-one sticky overstates migrate deviation |
| 8 | **PRODUCTION E2E PARTIAL** | 2 SSV vals → high EB → remove-one → migrate → production withdraw overcharge (~2×); **survives live hotfix** |

Test 6 does **not** use `mockSetClusterVUnits` / `mockWithdrawAllEthEarnings`. Tests 1–5 use existing project harness helpers only.

### Notes

- Pre-v2 `registerOperator` fee must be divisible by SSV `DEDUCTED_DIGITS` (1e7); PoC uses `OP_SSV_FEE_UNPACKED = 10_000_000_000`.
- After migrate, legacy ops receive default ETH fee via `ensureETHDefaults`.
- PoC proves the vulnerable path; it does not inventory live mainnet unmigrated SSV clusters (separate chain check for funds-at-risk quantification).

---

## Short one-liner (if the form box is tiny)

```text
Runnable Hardhat PoC (8 tests): https://gist.github.com/buger/2f845a13aea65a64c1dc35ba3e5d2bc3 — copy test to test/integration/audit/ on ssv-network@v2.0.0, then: npx hardhat test test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts (expect 8 passing). Includes production E2E with distinct-operator victim + withdrawAllOperatorEarnings.
```

---

## Form tips

| Do | Don’t |
|----|--------|
| Link the **secret gist** | Rely only on “see attached” with no steps |
| Give **copy path** + **one hardhat command** | Assume triage knows your local layout |
| State **8 passing** + what test 6 proves | Claim mainnet drain without saying PoC is local Hardhat |
| Note harness mocks are **upstream** | Upload full repo or extra mock contracts |

If the form has a file upload: upload only `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` (or a zip of that file + a short README), and still paste the run commands above.

---

## Related local files

- Full form description: `docs/audit/immunefi/SEC-SSV-05-immunefi-form-description.md`
- PoC source in-repo: `test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts`
- KI: `proof/known-issues/SEC-SSV-05.yaml`
