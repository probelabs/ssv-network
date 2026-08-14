/**
 * SSV Specter — Domain-fuzzer style metrics dump (Tare DOMAIN-FUZZER-METRICS port)
 *
 * Honest telemetry: wired angles, skips, ghost checks, spice, structural holes.
 * Prevents plan-theater by forcing numbers into reports.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { CATALOG_SIZE, HAZARDS, topSpice } from "../threat-model/catalog.ts";
import { HAZARD_TEMPLATES } from "../threat-model/hazard-templates.ts";
import { HOLES, MAX_STRUCTURAL_HOLES } from "../anti-fuzzer/holes.ts";
import { allScriptedWalks } from "../walks/scripted-walk.ts";
import { biasSanity, TOTAL_WEIGHT } from "../walks/biased-walker.ts";
import { CANONICAL_STICKY_PATHS } from "../sticky-grammar/paths.ts";
import { latticeStats } from "../precision-lattice/lattice.ts";
import { unalignedRows } from "../asymmetry/ssv-eth-matrix.ts";
import {
  equalOracleSet,
  enumerateCoalitions,
  boundaryCoalitions,
} from "../oracle-coalition/coalition.ts";

const __dir = dirname(fileURLToPath(import.meta.url));
const reportDir = join(__dir, "../reports");

export interface SpecterMetrics {
  generatedAt: string;
  catalog: {
    hazards: number;
    templates: number;
    topSpice: { id: string; spice: number }[];
  };
  structuralHoles: {
    count: number;
    max: number;
    ids: string[];
  };
  walks: {
    canonicalSticky: number;
    scripted: number;
    biasedTotalWeight: number;
    biasOk: boolean;
    criticalShare: number;
  };
  instruments: {
    latticeEntrypoints: number;
    latticePoints: number;
    latticeRejectExpected: number;
    oracleCoalitions: number;
    oracleBoundaryBelow: number | null;
    oracleBoundaryAt: number | null;
    asymmetryUnaligned: number;
  };
  discipline: {
    spiceIsNotSeverity: true;
    maxStructuralHoles: number;
    novelHighQuotaBanned: true;
  };
}

export function collectMetrics(): SpecterMetrics {
  const lat = latticeStats();
  const oracles = equalOracleSet(4, 7500);
  const coalitions = enumerateCoalitions(oracles, 7500);
  const { below, atOrAbove } = boundaryCoalitions(oracles, 7500);
  const bias = biasSanity();

  return {
    generatedAt: new Date().toISOString(),
    catalog: {
      hazards: CATALOG_SIZE,
      templates: HAZARD_TEMPLATES.length,
      topSpice: topSpice(8).map((h) => ({ id: h.id, spice: h.spiceRank })),
    },
    structuralHoles: {
      count: HOLES.length,
      max: MAX_STRUCTURAL_HOLES,
      ids: HOLES.map((h) => h.id),
    },
    walks: {
      canonicalSticky: CANONICAL_STICKY_PATHS.length,
      scripted: allScriptedWalks().length,
      biasedTotalWeight: TOTAL_WEIGHT,
      biasOk: bias.ok,
      criticalShare: bias.criticalShare,
    },
    instruments: {
      latticeEntrypoints: lat.entrypoints,
      latticePoints: lat.totalPoints,
      latticeRejectExpected: lat.rejectExpected,
      oracleCoalitions: coalitions.length,
      oracleBoundaryBelow: below?.totalWeight ?? null,
      oracleBoundaryAt: atOrAbove?.totalWeight ?? null,
      asymmetryUnaligned: unalignedRows().length,
    },
    discipline: {
      spiceIsNotSeverity: true,
      maxStructuralHoles: MAX_STRUCTURAL_HOLES,
      novelHighQuotaBanned: true,
    },
  };
}

export function metricsReportMd(m: SpecterMetrics = collectMetrics()): string {
  return [
    "# SSV Specter — Metrics Dump",
    "",
    `Generated: ${m.generatedAt}`,
    "",
    "## Catalog",
    `- hazards: **${m.catalog.hazards}**`,
    `- templates: **${m.catalog.templates}**`,
    `- top spice: ${m.catalog.topSpice.map((t) => `${t.id}(${t.spice})`).join(", ")}`,
    "",
    "## Structural holes",
    `- count: **${m.structuralHoles.count}** / max ${m.structuralHoles.max}`,
    `- ids: ${m.structuralHoles.ids.join(", ")}`,
    "",
    "## Walks",
    `- canonical sticky: ${m.walks.canonicalSticky}`,
    `- scripted: ${m.walks.scripted}`,
    `- biased weight total: ${m.walks.biasedTotalWeight} (critical share ${(m.walks.criticalShare * 100).toFixed(1)}%, ok=${m.walks.biasOk})`,
    "",
    "## Instruments",
    `- lattice: ${m.instruments.latticeEntrypoints} entrypoints, ${m.instruments.latticePoints} points, reject-expected ${m.instruments.latticeRejectExpected}`,
    `- oracle coalitions: ${m.instruments.oracleCoalitions} (below=${m.instruments.oracleBoundaryBelow}, at=${m.instruments.oracleBoundaryAt})`,
    `- asymmetry unaligned rows: ${m.instruments.asymmetryUnaligned}`,
    "",
    "## Discipline",
    `- spice ≠ severity: ${m.discipline.spiceIsNotSeverity}`,
    `- max structural holes: ${m.discipline.maxStructuralHoles}`,
    `- novel High quota banned: ${m.discipline.novelHighQuotaBanned}`,
    "",
    "```json",
    JSON.stringify(m, null, 2),
    "```",
    "",
  ].join("\n");
}

export function writeMetricsReport(): { md: string; json: string } {
  mkdirSync(reportDir, { recursive: true });
  const m = collectMetrics();
  const md = metricsReportMd(m);
  const mdPath = join(reportDir, "metrics.md");
  const jsonPath = join(reportDir, "metrics.json");
  writeFileSync(mdPath, md);
  writeFileSync(jsonPath, JSON.stringify(m, null, 2));
  return { md: mdPath, json: jsonPath };
}

/** Honesty assert for selftest / validation. */
export function metricsSanity(): { ok: boolean; detail: string } {
  const m = collectMetrics();
  const problems: string[] = [];
  if (m.catalog.hazards < 16) problems.push(`catalog too small: ${m.catalog.hazards}`);
  if (m.structuralHoles.count < 1 || m.structuralHoles.count > 5) {
    problems.push(`holes ${m.structuralHoles.count} not in 1..5`);
  }
  if (!m.walks.biasOk) problems.push("biasSanity failed");
  if (m.walks.scripted < 5) problems.push(`scripted walks ${m.walks.scripted}`);
  if (HAZARDS.some((h) => h.spiceRank < 0 || h.spiceRank > 100)) {
    problems.push("spice out of 0..100");
  }
  return {
    ok: problems.length === 0,
    detail: problems.length ? problems.join("; ") : "metrics sanity OK",
  };
}
