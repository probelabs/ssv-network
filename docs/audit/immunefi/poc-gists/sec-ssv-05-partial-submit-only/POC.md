# Proof of Concept

**Gist:** https://gist.github.com/buger/46a55d88b56db329bbe232f97835d3fd  

Full technical write-up: **`DESCRIPTION.md`** in this gist.

---

## Environment

- https://github.com/ssvlabs/ssv-network @ `v2.0.0` (Suite B loads **current mainnet hotfix** module bytecode)
- Node + `npm ci` + project Hardhat

## Steps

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

## Expected results

| Suite | File | Result |
|-------|------|--------|
| A | `sec-ssv-05-sticky-eb-phantom-vunits.test.ts` | All green — partial sticky overstate; honest-rescale control; zero-sticky control; multi-op scaling; end-to-end production withdraw |
| B | `sec-ssv-05-partial-live-hotfix-bytecode.test.ts` | **3 passing** — empty path fixed on live bytecode; partial path still ~2× overcharge |

## What this shows

1. Live hotfix modules still implement empty-path protection (control).  
2. Partial remove + migrate still overstates deviation on those same modules.  
3. Rescaling sticky after partial remove restores honest accounting (root cause = missing scale on remove).  
4. End-to-end cash-out uses production `withdrawAllOperatorEarnings` after a real upgrade and oracle EB update.

## Asset

https://etherscan.io/address/0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1
