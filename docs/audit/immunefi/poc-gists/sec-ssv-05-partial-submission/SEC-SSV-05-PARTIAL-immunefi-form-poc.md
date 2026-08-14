# SEC-SSV-05 PARTIAL — Immunefi form: Proof of Concept

## Proof of Concept (runnable)

### PoC package (secret gist)

**Staging (complete pack, ready to upload):**  
`docs/audit/immunefi/poc-gists/sec-ssv-05-partial-submission/`

Create secret gist:

```bash
cd docs/audit/immunefi/poc-gists/sec-ssv-05-partial-submission
# Token needs Gists: Read and write (fine-grained) or classic scope "gist"
export GH_TOKEN=...
./create-secret-gist.sh
# → prints https://gist.github.com/buger/...
```

Or UI: https://gist.github.com → **Create secret gist** → upload all files from that directory (see `00-SUBMISSION-INDEX.md`).

After creation, put the URL here and in Immunefi:

```text
Secret gist: https://gist.github.com/buger/6138879727eaefcaab3fa86ee3266a00
```

### Contents of the pack

- `00-SUBMISSION-INDEX.md` — map + form paste order  
- `SEC-SSV-05-PARTIAL-immunefi-report.md` — full report  
- `SEC-SSV-05-PARTIAL-immunefi-form-description.md` — description field  
- `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` — ADHD + PRODUCTION E2E PARTIAL  
- `sec-ssv-05-partial-live-hotfix-bytecode.test.ts` — live hotfix bytecode  
- `sec-ssv-05-partial-population.json` — **11** unmigrated SSV vc≥2  
- `sec-ssv-05-partial-economic-pin.json` — honest economics  
- `ADHD-partial-confidence.md` / `sec-ssv-05-partial-live-hotfix-verdict.md`

### Steps to reproduce

```bash
git clone https://github.com/ssvlabs/ssv-network.git
cd ssv-network
git checkout v2.0.0
npm ci

mkdir -p test/integration/audit
cp /path/to/sec-ssv-05-sticky-eb-phantom-vunits.test.ts test/integration/audit/
cp /path/to/sec-ssv-05-partial-live-hotfix-bytecode.test.ts test/integration/audit/

NO_GAS_ENFORCE=true npx hardhat test \
  test/integration/audit/sec-ssv-05-sticky-eb-phantom-vunits.test.ts \
  test/integration/audit/sec-ssv-05-partial-live-hotfix-bytecode.test.ts
```

### Expected

- Suite A: all green including **ADHD CONTROL**, **ADHD CONTRAPOSITIVE**, **ADHD ECONOMIC**, **PRODUCTION E2E PARTIAL**
- Suite B: **3 passing** — empty fixed on live code; PARTIAL still overstates ~2×

### One-liner

```text
Incomplete #614 residual: SSV partial remove keeps sticky EB; migrate overstates deviation on live Clusters/Validators. PoC: integration PARTIAL + live-bytecode suite (empty CONTROL green, PARTIAL open). Population: 11 unmigrated SSV clusters with vc≥2. Severity Medium. Pack: docs/audit/immunefi/poc-gists/sec-ssv-05-partial-submission/
```
