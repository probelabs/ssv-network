# SSV Specter

**Project-specific** adversarial instrumentation for [ssv-network](https://github.com/ssvlabs/ssv-network) — not a thin wrapper around Echidna/Foundry/generic mutational fuzzing.

If everyone runs the same generic tools, everyone finds the same shallow bugs. Specter encodes structure that is **unique to SSV v2**:

| Instrument | What only SSV has | Finds |
|---|---|---|
| **Shadow Ledger** | vUnits ceil, dual packing, dual fee indices | Accounting diffs vs SPEC |
| **Sticky Grammar** | Empty-remove residual EB + migrate | SEC-SSV-03/05-shaped paths |
| **Precision Lattice** | `1e7` SSV vs `1e5` ETH packing | MaxPrecision / wrong-scale |
| **Oracle Coalition** | cSSV-weighted quorum keys | Under-quorum finalization, mono block |
| **Asymmetry Matrix** | Parallel SSV vs ETH modules | Fix landed on one denom only |
| **Twin World** | Offline dual ledgers | Phantom vUnits before chain gas |
| **Walk Recorder** *(Tare port)* | Ring of last 64 sticky steps + dump on ghost fail | Minimize → CX regressions |
| **Biased Walker** *(Tare port)* | Non-uniform residual-risk terminals | EMPTY/MIGRATE/EB_MAX/LIQ mass |
| **Scripted Walk** *(Tare port)* | Fixed modular residual schedules | Deterministic KI joints |
| **Threat Catalog + Spice** *(Tare port)* | SSV-domain hazards; spice ≠ severity | Hunt priority without inventing Highs |
| **Spicy Oracles** *(Tare port)* | Hard theft + soft undercharge bps | Untrusted net theft gate |
| **Metrics Dump** *(Tare port)* | Catalog/holes/walks/instrument counts | Anti plan-theater telemetry |

## Quick start

```bash
# pure self-test + emit all reports
npx tsx tools/ssv-specter/cli.ts all

# individual instruments
npx tsx tools/ssv-specter/cli.ts sticky
npx tsx tools/ssv-specter/cli.ts lattice
npx tsx tools/ssv-specter/cli.ts oracle
npx tsx tools/ssv-specter/cli.ts twin-05
npx tsx tools/ssv-specter/cli.ts asymmetry
npx tsx tools/ssv-specter/cli.ts spice
npx tsx tools/ssv-specter/cli.ts metrics
npx tsx tools/ssv-specter/cli.ts walks
npx tsx tools/ssv-specter/cli.ts holes
npx tsx tools/ssv-specter/cli.ts minimize tools/ssv-specter/reports/walks/<dump>.json
```

Reports land in `tools/ssv-specter/reports/` (walk dumps → `reports/walks/`).

## Tiered CI (Tare `ci-domain-fuzzer` port)

```bash
bash scripts/ci-ssv-specter.sh fast       # PR default
bash scripts/ci-ssv-specter.sh extended   # + campaigns 01–05
bash scripts/ci-ssv-specter.sh nightly    # + SPECTER_MAX_CELLS=24
bash scripts/ci-ssv-specter.sh full       # + SPECTER_STRICT=1

# npm / just aliases
npm run test:pentest:fast
npm run test:pentest:extended
just specter-ci
just specter-ci-extended
```

| Tier | Contents | Invariants? |
|------|----------|-------------|
| **fast** | validation/* · threat · hunt-null · cx/* · selftest · campaigns 06/07/08/09 · sticky-grammar · canary · ghost-hard · anti-fuzzer | No |
| **extended** | fast + campaigns 01–05 `executeSample` | No |
| **nightly** | extended + `SPECTER_MAX_CELLS=24` | No |
| **full** | nightly + `SPECTER_STRICT=1` | No (never infinite loops) |

Hardhat full tree (ad hoc):

```bash
npm run test:pentest
# or
just test-pentest
```

## Tare-ported layers

| Layer | Path | Role |
|-------|------|------|
| Walk recorder | `walks/walk-recorder.ts` | Ring buffer; `dumpWalk` → `reports/walks/*.json`; optional hook in sticky `interpretPath` |
| Biased walker | `walks/biased-walker.ts` | `sampleWalk(seed, n)` weights EMPTY/MIGRATE/EB_MAX/LIQ/WDW |
| Scripted walk | `walks/scripted-walk.ts` | Fixed modular residual schedules |
| Minimizer | `walks/minimizer.ts` + `scripts/minimize_walk.md` | Dump → candidate suffixes → CX |
| Ghost hard | `ghosts/` + `test/pentest/validation/ghost-hard.test.ts` | G0–G7 hard · G10–G13 soft |
| Threat / spice | `threat-model/` | Catalog · SpicyOracles · hazard templates |
| Metrics | `metrics/telemetry.ts` | Anti plan-theater counts |
| Anti-fuzzer holes | `anti-fuzzer/holes.ts` (report: `reports/anti-fuzzer-holes.md`) | ≤5 structural holes + forced suites |
| Twin policy | `twin-policy/modes.ts` + campaign 09 | Honest vs Lazy oracle/liquidator |
| Hunt NULL | `test/pentest/hunt/` | Refuse-coded null cards (0 invent Highs) |
| CX library | `test/pentest/cx/` (`CX_<ID>_<ShortName>.test.ts`) | Minimized KI residuals + mutation guards |
| Residuals | `proof/residuals/` | Refuse map Track B |
| Kill-blind | `docs/audit/KILL-BLIND-RESIDUAL-PROTOCOL.md` | Cold residual pass |
| Evidence freeze | `docs/audit/freeze/top10-evidence/` | Ship-set + prod bind + bindings |

### Walk recorder usage

```ts
import { WalkRecorder } from "./walks/walk-recorder.ts";
import { interpretPath } from "./sticky-grammar/interpreter.ts";

const walk = new WalkRecorder();
const report = await interpretPath(path, {
  walkRecorder: walk,
  dumpOnGhostFail: true, // writes reports/walks/ghost-fail-*.json
});
// walk.dumpWalk("manual-reason");
```

### Biased walker usage

```ts
import { sampleWalk, criticalHits } from "./walks/biased-walker.ts";

const tokens = sampleWalk(42, 64);
// expect criticalHits(tokens) >= floor(64/3) on residual-risk mass
```

## How to use for hunting

1. **Plan** — `cli.ts plan` sizes the specialized search space.
2. **Sticky first** — run grammar paths against harnesses (empty → migrate is where residual KIs live).
3. **Bias deep walks** — `sampleWalk` toward residual terminals; record with WalkRecorder.
4. **Lattice every value entrypoint** — deposit/fee/stake with residue classes, not random wei.
5. **Shadow-diff** — after each path step, recompute burns with `shadow-ledger/formulas.ts` and compare to chain.
6. **Asymmetry pass** — for each unaligned matrix row, write one dual-denom test.
7. **Oracle boundaries** — execute `boundaryCoalitions` schedules on `commitRoot`.
8. **Minimize** — on hard fail, dump walk → promote CX under `test/pentest/cx/`.

## Relation to existing tests

| Layer | Role |
|---|---|
| `test/unit`, `test/integration` | Spec / regression correctness |
| `test/echidna` | Random invariant fuzz (shared industry approach) |
| `test/integration/audit/sec-ssv-*` | Concrete KI reproducers |
| **`tools/ssv-specter`** | **Search strategy + offline oracles specialized to SSV** |
| `test/pentest` | Hardhat binding of Specter plans to live harnesses |
| `docs/audit/freeze/top10-evidence` | Ship/skip freeze receipt (0 novel Specter Highs) |

## Design principle

> Prefer **small models that know the protocol** over **large general fuzzers that don't**.

Specter will not replace Echidna. It tells Echidna *where to look* and tells humans *which sequences are high-value* before gas is spent.
