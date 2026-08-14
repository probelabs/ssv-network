/**
 * SSV Specter — Scripted Walk (Tare ScriptedWalk port)
 *
 * Fixed modular op schedules for deterministic campaigns. Unlike biased random
 * walks, scripted walks are hand-authored sequences that *must* hit residual
 * joints (EMPTY→MIGRATE, EB_MAX→EMPTY→REG, stale LIQ).
 *
 * Used by:
 *   - offline twin interpretation
 *   - sticky-grammar campaigns
 *   - walk recorder dump → CX minimization seeds
 */

import type { StickyTerminal } from "../sticky-grammar/paths.ts";
import { CANONICAL_STICKY_PATHS, type StickyPath } from "../sticky-grammar/paths.ts";
import { HAZARD_TEMPLATES } from "../threat-model/hazard-templates.ts";

export interface ScriptedWalk {
  id: string;
  tokens: StickyTerminal[];
  hypothesis: string;
  relatedKI?: string[];
  /** Modular schedule name for telemetry */
  module: "sticky-ki" | "conservation" | "liquidation" | "composition" | "hazard-tpl";
}

/** Hand-authored deterministic schedules (always include in extended CI). */
export const SCRIPTED_WALKS: readonly ScriptedWalk[] = [
  // From canonical sticky paths
  ...CANONICAL_STICKY_PATHS.map(
    (p: StickyPath): ScriptedWalk => ({
      id: `SCRIPTED-${p.id}`,
      tokens: [...p.tokens],
      hypothesis: p.hypothesis,
      relatedKI: p.relatedKI,
      module: "sticky-ki",
    }),
  ),

  // Conservation modular schedule
  {
    id: "SCRIPTED-CONSERVATION-BASIC",
    tokens: ["REG", "DEP", "MINE", "MINE", "WDW", "SNAPSHOT"],
    hypothesis: "Deposit/mine/withdraw preserves hard G1 conservation",
    module: "conservation",
  },
  {
    id: "SCRIPTED-CONSERVATION-LIQ",
    tokens: ["REG", "DEP", "MINE", "WDW", "WDW", "LIQ", "SNAPSHOT"],
    hypothesis: "Near-liq withdraw then liquidate — no underfund",
    module: "liquidation",
  },

  // Composition: double empty cycle (SEC-SSV-05 amplify)
  {
    id: "SCRIPTED-DOUBLE-EMPTY-MIGRATE",
    tokens: [
      "REG",
      "EB_HIGH",
      "EMPTY",
      "REG",
      "EB_MAX",
      "EMPTY",
      "MIGRATE",
      "SNAPSHOT",
    ],
    hypothesis: "Two empty cycles with escalating EB maximize sticky residual",
    relatedKI: ["SEC-SSV-05"],
    module: "composition",
  },

  // Lazy-oracle model offline (soft)
  {
    id: "SCRIPTED-STALE-LIQ-SOFT",
    tokens: ["REG", "EB_HIGH", "MINE", "MINE", "LIQ", "SNAPSHOT"],
    hypothesis: "Liq without intervening EB refresh models SEC-SSV-04 soft residual",
    relatedKI: ["SEC-SSV-04"],
    module: "liquidation",
  },
];

/** Scripted walks derived from hazard templates that have sticky tokens. */
export function scriptedFromHazardTemplates(): ScriptedWalk[] {
  const out: ScriptedWalk[] = [];
  for (const t of HAZARD_TEMPLATES) {
    if (!t.tokens?.length) continue;
    out.push({
      id: `SCRIPTED-TPL-${t.id}`,
      tokens: [...t.tokens],
      hypothesis: t.hypothesis,
      module: "hazard-tpl",
    });
  }
  return out;
}

/** All scripted walks (canonical + hazard templates). */
export function allScriptedWalks(): ScriptedWalk[] {
  const seen = new Set<string>();
  const out: ScriptedWalk[] = [];
  for (const w of [...SCRIPTED_WALKS, ...scriptedFromHazardTemplates()]) {
    if (seen.has(w.id)) continue;
    seen.add(w.id);
    out.push(w);
  }
  return out;
}

export function scriptedByModule(
  module: ScriptedWalk["module"],
): ScriptedWalk[] {
  return allScriptedWalks().filter((w) => w.module === module);
}

export function scriptedById(id: string): ScriptedWalk | undefined {
  return allScriptedWalks().find((w) => w.id === id);
}

/** Replay sketch string for CX paste. */
export function walkToReplaySketch(tokens: readonly StickyTerminal[]): string {
  return tokens.join(" → ");
}
