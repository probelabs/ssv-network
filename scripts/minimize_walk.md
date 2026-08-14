# Minimize a Specter walk dump → CX regression

**Port of:** Tare `scripts/minimize_walk.md` + `DOMAIN-FUZZER-MINIMIZER.md`  
**Tools:** `tools/ssv-specter/walks/walk-recorder.ts`, `minimizer.ts`  
**Destination:** `test/pentest/cx/CX_<ID>_<ShortName>.test.ts`

---

## 1. Capture a dump

On hard ghost fail (or manual):

```bash
# Offline sticky interpret with dumpOnGhostFail
npx tsx -e '
import { interpretPathOffline } from "./tools/ssv-specter/sticky-grammar/interpreter.ts";
import { WalkRecorder } from "./tools/ssv-specter/walks/walk-recorder.ts";
import { CANONICAL_STICKY_PATHS } from "./tools/ssv-specter/sticky-grammar/paths.ts";

const walk = new WalkRecorder();
const path = CANONICAL_STICKY_PATHS[0];
const report = await interpretPathOffline(path, { walkRecorder: walk, dumpOnGhostFail: true });
console.log(report.ghostHardOk, report.alerts);
if (!report.ghostHardOk) walk.dumpWalk("manual-fail");
'
```

Dumps land in `tools/ssv-specter/reports/walks/*.json`.

Or from a Hardhat campaign failure, look for `dumpWalk` / walk JSON in logs.

---

## 2. Generate candidates

```bash
npx tsx tools/ssv-specter/cli.ts minimize tools/ssv-specter/reports/walks/<dump>.json
```

Or in code:

```ts
import { readFileSync } from "node:fs";
import { minimizeCandidates, formatMinimizeReport } from "./tools/ssv-specter/walks/minimizer.ts";

const dump = JSON.parse(readFileSync("…/ghost-fail-….json", "utf8"));
console.log(formatMinimizeReport(dump));
```

Try candidates **shortest first** that still reproduce the hard fail offline.

---

## 3. Offline replay

```ts
import { interpretPathOffline } from "./tools/ssv-specter/sticky-grammar/interpreter.ts";

const tokens = ["REG", "EB_HIGH", "EMPTY", "MIGRATE", "SNAPSHOT"];
const path = { id: "MIN", tokens, hypothesis: "…", watch: [] };
const r = await interpretPathOffline(path);
// assert !r.ghostHardOk OR r.alerts includes PHANTOM/STICKY for KI shapes
```

---

## 4. Promote to CX

1. Create `test/pentest/cx/CX_<ID>_<ShortName>.test.ts`
2. Prefer **direct harness calls** over long grammar when the lethal suffix is clear
3. Assert:
   - hard ghost / shadow identity, **or**
   - known residual KI shape (sticky vUnits, undercharge) as **regression**, not novel High
4. Add mutation guard row if this is ship-set (see `CX_MutationGuards.test.ts`)

Naming:

| Kind | Example |
|------|---------|
| KI regression | `CX_SEC_SSV_05_PhantomMigrate.test.ts` |
| Novel hard (rare) | `CX_G1_Underfund_SharedOps.test.ts` |
| Soft residual only | Prefer residual YAML, not CX that fails CI on soft alone |

---

## 5. Classify (anti-dilution)

| Observation | Action |
|-------------|--------|
| Hard G* break + untrusted path | High-class candidate until harness-disproved |
| Soft Lazy-oracle undercharge only | `OOS_TRUST` / SEC-SSV-04 residual — **do not** invent High |
| Restates SEC-SSV-01..05 | KI regression CX only — park as novel |
| Plan matrix / spice score alone | Not a finding |

Update `proof/residuals/` if closing a residual; update freeze submit-set if ship decision changes.

---

## 6. Limits (honest)

| Limit | Implication |
|-------|-------------|
| Ring cap 64 | Long walks lose prefix; keep lethal **suffix** |
| No auto-DDMin | Hand minimize for audit clarity |
| Soft hits in dump | Telemetry — not severity |
| Offline ≠ chain | Live CX for ship set still required |

---

## 7. CI gate

Fast tier runs existing CX library — not discovery:

```bash
bash scripts/ci-ssv-specter.sh fast
```
