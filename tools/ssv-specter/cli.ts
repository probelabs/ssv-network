#!/usr/bin/env npx tsx
/**
 * SSV Specter CLI — specialized pen-test instruments for ssv-network.
 *
 * Usage:
 *   npx tsx tools/ssv-specter/cli.ts plan
 *   npx tsx tools/ssv-specter/cli.ts sticky
 *   npx tsx tools/ssv-specter/cli.ts lattice
 *   npx tsx tools/ssv-specter/cli.ts oracle
 *   npx tsx tools/ssv-specter/cli.ts asymmetry
 *   npx tsx tools/ssv-specter/cli.ts twin-05
 *   npx tsx tools/ssv-specter/cli.ts spice
 *   npx tsx tools/ssv-specter/cli.ts metrics
 *   npx tsx tools/ssv-specter/cli.ts walks
 *   npx tsx tools/ssv-specter/cli.ts minimize <dump.json>
 *   npx tsx tools/ssv-specter/cli.ts holes
 *   npx tsx tools/ssv-specter/cli.ts selftest
 *   npx tsx tools/ssv-specter/cli.ts all
 */

import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expandStickyGrammar, pathToString, CANONICAL_STICKY_PATHS } from "./sticky-grammar/paths.ts";
import { latticeStats, protocolLattices, crossScalePoison } from "./precision-lattice/lattice.ts";
import {
  equalOracleSet,
  enumerateCoalitions,
  boundaryCoalitions,
  rootAdversaryPlans,
} from "./oracle-coalition/coalition.ts";
import { asymmetryReport, unalignedRows } from "./asymmetry/ssv-eth-matrix.ts";
import { simulateSecSsv05Shape } from "./twin-world/simulator.ts";
import {
  ebToVUnits,
  shadowEthFeeBurn,
  packingOk,
  ETH_DEDUCTED,
  SSV_DEDUCTED,
} from "./shadow-ledger/formulas.ts";
import { catalogReportMd, CATALOG_SIZE, topSpice } from "./threat-model/catalog.ts";
import { HAZARD_TEMPLATES } from "./threat-model/hazard-templates.ts";
import { writeMetricsReport, metricsSanity, collectMetrics } from "./metrics/telemetry.ts";
import { allScriptedWalks, walkToReplaySketch } from "./walks/scripted-walk.ts";
import { sampleWalk, criticalHits, biasSanity } from "./walks/biased-walker.ts";
import { formatMinimizeReport, minimizeCandidates } from "./walks/minimizer.ts";
import type { WalkDump } from "./walks/walk-recorder.ts";
import { HOLES, MAX_STRUCTURAL_HOLES } from "./anti-fuzzer/holes.ts";
import { FORCED_SUITES } from "./anti-fuzzer/forced-suites.ts";

const __dir = dirname(fileURLToPath(import.meta.url));
const reportDir = join(__dir, "reports");

function out(name: string, body: string): void {
  mkdirSync(reportDir, { recursive: true });
  const path = join(reportDir, name);
  writeFileSync(path, body);
  console.log(`wrote ${path}`);
}

function cmdPlan(): void {
  const sticky = expandStickyGrammar(40);
  const lat = latticeStats();
  const oracles = equalOracleSet(4, 7500);
  const coalitions = enumerateCoalitions(oracles, 7500);
  const unaligned = unalignedRows();
  const body = [
    "# SSV Specter — Master Plan",
    "",
    "Specialized instruments (not generic Echidna/Foundry wrappers):",
    "1. **Shadow Ledger** — SPEC formula mirror for differential accounting",
    "2. **Sticky Grammar** — empty/migrate/EB path generator for SEC-SSV-03/05",
    "3. **Precision Lattice** — packing residue classes (1e5 / 1e7)",
    "4. **Oracle Coalition** — weighted quorum boundary schedules",
    "5. **Asymmetry Matrix** — SSV vs ETH path duals",
    "6. **Twin World** — offline dual-ledger simulator",
    "",
    "## Counts",
    `- sticky paths: ${sticky.length} (${CANONICAL_STICKY_PATHS.length} canonical)`,
    `- lattice entrypoints: ${lat.entrypoints}, points: ${lat.totalPoints} (expect reject ${lat.rejectExpected})`,
    `- oracle coalitions (4 slots): ${coalitions.length}`,
    `- asymmetry unaligned rows: ${unaligned.length}`,
    "",
    "## Why this is different",
    "Everyone running the same generic fuzzer converges on the same shallow bugs.",
    "Specter encodes *SSV-only* structure: dual denomination, vUnits ceil, sticky EB,",
    "upgrade-horizon fee words, packing scales, and weighted oracle keys.",
    "",
  ].join("\n");
  out("master-plan.md", body);
  console.log(body);
}

function cmdSticky(): void {
  const paths = expandStickyGrammar(40);
  const body = [
    "# Sticky-State Grammar Paths",
    "",
    ...paths.map(
      (p) =>
        `## ${p.id}\n${pathToString(p)}\n\n- hypothesis: ${p.hypothesis}\n- KI: ${(p.relatedKI ?? []).join(", ") || "—"}\n- watch: ${p.watch.join(", ")}\n`
    ),
  ].join("\n");
  out("sticky-paths.md", body);
  console.log(`sticky paths: ${paths.length}`);
}

function cmdLattice(): void {
  const lattices = protocolLattices();
  const poison = crossScalePoison();
  const stats = latticeStats();
  const lines = [
    "# Precision Lattice",
    "",
    "```json",
    JSON.stringify(stats, null, 2),
    "```",
    "",
    "## Cross-scale poison",
    ...poison.map((p) => `- ${p.label}: ethOk=${p.ethOk} ssvOk=${p.ssvOk}`),
    "",
    "## Entrypoints",
  ];
  for (const L of lattices) {
    lines.push(`### ${L.entrypoint} (${L.scale}) — ${L.points.length} points`);
    for (const pt of L.points.slice(0, 8)) {
      lines.push(`- ${pt.label} value=${pt.value} ok=${pt.packingOk}`);
    }
  }
  out("precision-lattice.md", lines.join("\n"));
  console.log(JSON.stringify(stats));
}

function cmdOracle(): void {
  const oracles = equalOracleSet(4, 7500);
  const all = enumerateCoalitions(oracles, 7500);
  const { below, atOrAbove } = boundaryCoalitions(oracles, 7500);
  const plans = rootAdversaryPlans();
  const body = {
    oracles,
    coalitionCount: all.length,
    boundaryBelow: below,
    boundaryAtOrAbove: atOrAbove,
    adversaryPlans: plans,
  };
  out("oracle-coalitions.json", JSON.stringify(body, null, 2));
  console.log(
    `coalitions=${all.length} below=${below?.totalWeight} at=${atOrAbove?.totalWeight}`
  );
}

function cmdAsymmetry(): void {
  const md = asymmetryReport();
  out("asymmetry-matrix.md", md);
  console.log(`unaligned: ${unalignedRows().length}`);
}

function cmdTwin05(): void {
  const s = simulateSecSsv05Shape();
  const body = {
    alerts: s.alerts,
    ssv: {
      validatorCount: s.ssv.validatorCount.toString(),
      explicitVUnits: s.ssv.explicitVUnits.toString(),
    },
    eth: {
      validatorCount: s.eth.validatorCount.toString(),
      explicitVUnits: s.eth.explicitVUnits.toString(),
      balance: s.eth.balance.toString(),
    },
  };
  out("twin-sec-ssv-05.json", JSON.stringify(body, null, 2));
  console.log("alerts:", s.alerts);
  if (!s.alerts.some((a) => a.includes("PHANTOM") || a.includes("STICKY"))) {
    console.warn("expected sticky/phantom alerts — check twin model");
  }
}

function cmdSpice(): void {
  const md = catalogReportMd();
  out("threat-catalog.md", md);
  console.log(`hazards=${CATALOG_SIZE} templates=${HAZARD_TEMPLATES.length}`);
  console.log(
    "top spice:",
    topSpice(5)
      .map((h) => `${h.id}@${h.spiceRank}`)
      .join(", "),
  );
}

function cmdMetrics(): void {
  const paths = writeMetricsReport();
  const m = collectMetrics();
  console.log(JSON.stringify(m, null, 2));
  console.log(`wrote ${paths.md}`);
  console.log(`wrote ${paths.json}`);
}

function cmdWalks(): void {
  const scripted = allScriptedWalks();
  const bias = biasSanity();
  const sample = sampleWalk(42, 32);
  const lines = [
    "# Scripted + biased walks",
    "",
    `## Scripted (${scripted.length})`,
    ...scripted.map(
      (w) =>
        `### ${w.id} [${w.module}]\n${walkToReplaySketch(w.tokens)}\n\n- ${w.hypothesis}\n`,
    ),
    "",
    `## Biased sample seed=42 n=32`,
    walkToReplaySketch(sample),
    "",
    `criticalHits=${criticalHits(sample)} / 32`,
    `biasSanity: ${bias.detail} ok=${bias.ok}`,
    "",
  ];
  out("walks.md", lines.join("\n"));
  console.log(
    `scripted=${scripted.length} biasOk=${bias.ok} sampleCritical=${criticalHits(sample)}`,
  );
}

function cmdMinimize(): void {
  const dumpPath = process.argv[3];
  if (!dumpPath || !existsSync(dumpPath)) {
    console.error("usage: cli.ts minimize <path-to-walk-dump.json>");
    process.exit(2);
  }
  const dump = JSON.parse(readFileSync(dumpPath, "utf8")) as WalkDump;
  const md = formatMinimizeReport(dump);
  const cands = minimizeCandidates(dump);
  const outName = `minimize-${Date.now()}.md`;
  out(outName, md);
  console.log(md);
  console.log(`candidates=${cands.length}`);
}

function cmdHoles(): void {
  const lines = [
    "# Structural anti-fuzzer holes",
    "",
    `Count: **${HOLES.length}** / max ${MAX_STRUCTURAL_HOLES}`,
    "",
    ...HOLES.map(
      (h) =>
        `## ${h.id}\n${h.description}\n\n- why: ${h.why_invisible}\n- forced: \`${h.forced_suite}\`\n- reopen_if: ${h.reopen_if}\n`,
    ),
    "",
    "## Forced suite map",
    "```json",
    JSON.stringify(FORCED_SUITES, null, 2),
    "```",
    "",
  ];
  out("anti-fuzzer-holes.md", lines.join("\n"));
  console.log(`holes=${HOLES.length}`);
}

function cmdSelfTest(): void {
  // pure formula sanity
  if (ebToVUnits(32n) !== 10_000n) throw new Error("ebToVUnits(32) != 10000");
  if (ebToVUnits(64n) !== 20_000n) throw new Error("ebToVUnits(64) != 20000");
  if (ebToVUnits(2048n) !== 640_000n) throw new Error("ebToVUnits(2048)");
  if (!packingOk(100_000n, ETH_DEDUCTED)) throw new Error("eth pack");
  if (packingOk(99_999n, ETH_DEDUCTED)) throw new Error("eth pack reject");
  if (!packingOk(10_000_000n, SSV_DEDUCTED)) throw new Error("ssv pack");

  const burn = shadowEthFeeBurn(
    {
      balance: 10n ** 18n,
      index: 0n,
      networkFeeIndex: 0n,
      validatorCount: 1n,
      explicitVUnits: 0n,
      active: true,
    },
    10_000n,
    0n
  );
  if (burn.vUnits !== 10_000n) throw new Error("implicit vUnits");

  const twin = simulateSecSsv05Shape();
  if (twin.ssv.explicitVUnits === 0n) throw new Error("twin should keep sticky vUnits on empty SSV");
  if (!twin.alerts.length) throw new Error("twin should alert on migrate sticky");

  // Tare-ported layers
  if (CATALOG_SIZE < 16) throw new Error(`catalog too small: ${CATALOG_SIZE}`);
  if (HOLES.length < 1 || HOLES.length > MAX_STRUCTURAL_HOLES) {
    throw new Error(`holes ${HOLES.length} not in 1..${MAX_STRUCTURAL_HOLES}`);
  }
  const bias = biasSanity();
  if (!bias.ok) throw new Error(`biasSanity: ${bias.detail}`);
  if (allScriptedWalks().length < 5) throw new Error("scripted walks too few");
  const ms = metricsSanity();
  if (!ms.ok) throw new Error(ms.detail);

  console.log("ssv-specter self-test OK");
}

const cmd = process.argv[2] ?? "all";
const cmds: Record<string, () => void> = {
  plan: cmdPlan,
  sticky: cmdSticky,
  lattice: cmdLattice,
  oracle: cmdOracle,
  asymmetry: cmdAsymmetry,
  "twin-05": cmdTwin05,
  spice: cmdSpice,
  metrics: cmdMetrics,
  walks: cmdWalks,
  minimize: cmdMinimize,
  holes: cmdHoles,
  selftest: cmdSelfTest,
  all: () => {
    cmdSelfTest();
    cmdPlan();
    cmdSticky();
    cmdLattice();
    cmdOracle();
    cmdAsymmetry();
    cmdTwin05();
    cmdSpice();
    cmdMetrics();
    cmdWalks();
    cmdHoles();
  },
};

if (!cmds[cmd]) {
  console.error(`unknown command ${cmd}; try: ${Object.keys(cmds).join("|")}`);
  process.exit(1);
}
cmds[cmd]!();
