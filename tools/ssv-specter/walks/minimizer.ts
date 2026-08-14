/**
 * SSV Specter — Walk Minimizer helpers (Tare minimizer port)
 *
 * Hand-minimization support (no auto-DDMin): given a WalkDump / replay sketch,
 * produce candidate shortened sequences by prefix deletion and binary split
 * hints. Operator follows scripts/minimize_walk.md → CX_* test.
 */

import type { StickyTerminal } from "../sticky-grammar/paths.ts";
import type { WalkDump, WalkStep } from "./walk-recorder.ts";

export interface MinimizeCandidate {
  /** Shortened token list */
  tokens: string[];
  /** Strategy used */
  strategy: "suffix" | "drop-prefix" | "drop-noop" | "binary-halves" | "lethal-window";
  /** Human note */
  note: string;
}

const NOOP_ISH = new Set(["SNAPSHOT", "MINE"]);

/**
 * Extract replay sketch from a walk dump (JSON from dumpWalk).
 */
export function sketchFromDump(dump: WalkDump): string[] {
  if (dump.replaySketch?.length) return [...dump.replaySketch];
  return dump.steps.map((s) => String(s.action));
}

/**
 * Find first step index where ghostHardOk became false (lethal step).
 * Returns -1 if all ok.
 */
export function firstFailIndex(steps: readonly WalkStep[]): number {
  return steps.findIndex((s) => s.ghostHardOk === false);
}

/**
 * Generate minimization candidates from a dump.
 * Prefer: lethal suffix → drop leading REG/DEP noise → drop SNAPSHOT noops → halves.
 */
export function minimizeCandidates(dump: WalkDump): MinimizeCandidate[] {
  const sketch = sketchFromDump(dump);
  if (sketch.length === 0) return [];

  const out: MinimizeCandidate[] = [];
  const failIdx = firstFailIndex(dump.steps);

  // 1. Lethal window: from last REG before fail to fail (or last 8 steps)
  if (failIdx >= 0) {
    let start = Math.max(0, failIdx - 7);
    for (let i = failIdx; i >= 0; i--) {
      if (sketch[i] === "REG" || sketch[i] === "MIGRATE" || sketch[i] === "EMPTY") {
        start = i;
        // keep scanning for earlier seed REG
        if (sketch[i] === "REG") break;
      }
    }
    const tokens = sketch.slice(start, failIdx + 1);
    out.push({
      tokens,
      strategy: "lethal-window",
      note: `fail at step ${failIdx}; window [${start}..${failIdx}]`,
    });
    // pure suffix from fail-7
    out.push({
      tokens: sketch.slice(Math.max(0, failIdx - 5), failIdx + 1),
      strategy: "suffix",
      note: "last 6 steps including fail",
    });
  } else {
    // soft-only dump: keep last 8
    out.push({
      tokens: sketch.slice(-8),
      strategy: "suffix",
      note: "no hard fail — last 8 for soft residual CX",
    });
  }

  // 2. Drop prefix of length k for k in 1..n/2
  const maxDrop = Math.min(sketch.length - 2, Math.floor(sketch.length / 2));
  for (let k = 1; k <= maxDrop && k <= 4; k++) {
    out.push({
      tokens: sketch.slice(k),
      strategy: "drop-prefix",
      note: `drop first ${k} actions`,
    });
  }

  // 3. Drop SNAPSHOT / pure observation noops (keep one trailing SNAPSHOT)
  const stripped = sketch.filter((t, i) => {
    if (!NOOP_ISH.has(t)) return true;
    // keep MINE if not redundant consecutive
    if (t === "MINE") {
      return i === 0 || sketch[i - 1] !== "MINE";
    }
    // drop intermediate SNAPSHOT
    return i === sketch.length - 1;
  });
  if (stripped.length < sketch.length && stripped.length >= 2) {
    out.push({
      tokens: stripped,
      strategy: "drop-noop",
      note: "removed intermediate SNAPSHOT and consecutive MINE",
    });
  }

  // 4. Binary halves (replay each half separately)
  if (sketch.length >= 4) {
    const mid = Math.floor(sketch.length / 2);
    out.push({
      tokens: sketch.slice(0, mid),
      strategy: "binary-halves",
      note: "first half — if still fails, bug early",
    });
    out.push({
      tokens: sketch.slice(mid),
      strategy: "binary-halves",
      note: "second half — needs re-seed REG if fails alone",
    });
  }

  // Dedupe by token join
  const seen = new Set<string>();
  return out.filter((c) => {
    const k = c.tokens.join(",");
    if (seen.has(k) || c.tokens.length === 0) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Format candidates as markdown for operator clipboard.
 */
export function formatMinimizeReport(dump: WalkDump): string {
  const sketch = sketchFromDump(dump);
  const cands = minimizeCandidates(dump);
  const lines = [
    "# Walk minimize report",
    "",
    `**Reason:** ${dump.reason}`,
    `**Dumped at:** ${dump.dumpedAt}`,
    `**Retained:** ${dump.retained} / total ${dump.total} (cap ${dump.cap})`,
    "",
    "## Full replay sketch",
    "",
    "```",
    sketch.join(" → "),
    "```",
    "",
    "## Candidates (try shortest that still reproduces hard fail)",
    "",
  ];
  for (const [i, c] of cands.entries()) {
    lines.push(`### ${i + 1}. ${c.strategy}`);
    lines.push(`- ${c.note}`);
    lines.push("```");
    lines.push(c.tokens.join(" → "));
    lines.push("```");
    lines.push("");
  }
  lines.push("## Next steps");
  lines.push("");
  lines.push("1. Replay offline: `interpretPathOffline({ tokens })`");
  lines.push("2. If hard fail holds, write `test/pentest/cx/CX_<ID>_<ShortName>.test.ts`");
  lines.push("3. Classify: novel vs KI refile vs soft OOS_TRUST (see proof/residuals)");
  lines.push("4. See `scripts/minimize_walk.md` for full recipe");
  lines.push("");
  return lines.join("\n");
}

/**
 * Suggest a CX test filename from dump reason + tokens.
 */
export function suggestCxName(dump: WalkDump, shortName: string): string {
  const safe = shortName.replace(/[^A-Za-z0-9_]/g, "_");
  return `CX_${safe}.test.ts`;
}

/** Type guard for sticky terminal strings. */
export function asStickyTokens(tokens: string[]): StickyTerminal[] {
  return tokens as StickyTerminal[];
}
