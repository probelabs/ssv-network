/**
 * SSV Specter — Biased Walker (TareBiasedWalker port)
 *
 * Non-uniform sampling of sticky terminals + residual-risk pen-test angles.
 * Uniform walks under-sample multi-step EMPTY→MIGRATE / EB_MAX / LIQ / FEE_EXEC
 * hazards (SEC-SSV-03/05 shapes). Weights re-emphasize residual risk without
 * zeroing any action.
 *
 * Offline only: sampleWalk(seed, nSteps) → StickyTerminal[].
 */

import type { StickyTerminal } from "../sticky-grammar/paths.ts";

/** Terminals available to the biased walker (subset + pen-test angles as terminals). */
export const BIASED_TERMINALS: readonly StickyTerminal[] = [
  "REG",
  "REM",
  "EMPTY",
  "DEP",
  "WDW",
  "LIQ",
  "REACT",
  "MIGRATE",
  "EB_HIGH",
  "EB_MAX",
  "MINE",
  "SNAPSHOT",
] as const;

/**
 * Relative weights (Tare-style tiers).
 *
 * Critical residual risk: EMPTY, MIGRATE, EB_MAX, LIQ, FEE-like (WDW as fee surface)
 * High: EB_HIGH, REG (seed state), MINE (accrue)
 * Medium: DEP, REACT, REM
 * Low / often-noop observation: SNAPSHOT
 */
const WEIGHT: Record<StickyTerminal, number> = {
  REG: 8,
  REM: 3,
  EMPTY: 14, // critical — SEC-SSV-03/05 empty path
  DEP: 5,
  WDW: 10, // fee / withdraw surface (fee-execute analogue)
  LIQ: 12, // critical residual liquidation
  REACT: 4,
  MIGRATE: 14, // critical — SEC-SSV-05 migrate phantom
  EB_HIGH: 10,
  EB_MAX: 14, // critical — max EB stress
  MINE: 8,
  SNAPSHOT: 2, // low — observation only
};

/** Sum of weights — must match fold of WEIGHT over BIASED_TERMINALS. */
export const TOTAL_WEIGHT: number = BIASED_TERMINALS.reduce((s, t) => s + WEIGHT[t], 0);

export function weightOf(token: StickyTerminal): number {
  return WEIGHT[token] ?? 1;
}

export function sumWeights(): number {
  let s = 0;
  for (const t of BIASED_TERMINALS) s += weightOf(t);
  return s;
}

/** Deterministic 32-bit-ish mix from seed + step (mirrors keccak pick). */
export function mixSeed(seed: number | bigint | string, step: number): number {
  const s =
    typeof seed === "string"
      ? [...seed].reduce((a, c) => ((a * 31 + c.charCodeAt(0)) >>> 0), 0)
      : Number(BigInt(seed) & 0xffffffffn);
  // xorshift-ish
  let x = (s ^ (step * 0x9e3779b9)) >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return x >>> 0;
}

/**
 * Sample one terminal with non-uniform weights.
 * @returns chosen terminal + raw entropy
 */
export function pickTerminal(seed: number | bigint | string, step: number): {
  token: StickyTerminal;
  r: number;
} {
  const r = mixSeed(seed, step);
  const x = r % TOTAL_WEIGHT;
  let acc = 0;
  for (const t of BIASED_TERMINALS) {
    acc += weightOf(t);
    if (x < acc) return { token: t, r };
  }
  return { token: "REG", r };
}

/**
 * Sample a biased walk of `nSteps` terminals (deterministic for seed).
 * Prefers residual-risk actions (EMPTY, MIGRATE, EB_MAX, LIQ, fee/withdraw).
 */
export function sampleWalk(seed: number | bigint | string, nSteps: number): StickyTerminal[] {
  if (nSteps < 0) throw new Error("nSteps must be >= 0");
  const out: StickyTerminal[] = [];
  for (let i = 0; i < nSteps; i++) {
    out.push(pickTerminal(seed, i).token);
  }
  return out;
}

/** Count how many steps landed on critical residual-risk terminals. */
export function criticalHits(walk: readonly StickyTerminal[]): number {
  const critical = new Set<StickyTerminal>(["EMPTY", "MIGRATE", "EB_MAX", "LIQ", "WDW"]);
  return walk.filter((t) => critical.has(t)).length;
}

/** Telemetry: frequency table for a walk. */
export function frequencyTable(walk: readonly StickyTerminal[]): Record<string, number> {
  const freq: Record<string, number> = {};
  for (const t of walk) freq[t] = (freq[t] ?? 0) + 1;
  return freq;
}

/**
 * Assert weight table integrity (unit tests / selftest).
 * Critical residual actions must dominate low-weight observation.
 */
export function biasSanity(): {
  ok: boolean;
  total: number;
  criticalShare: number;
  detail: string;
} {
  const total = sumWeights();
  const critical =
    weightOf("EMPTY") + weightOf("MIGRATE") + weightOf("EB_MAX") + weightOf("LIQ") + weightOf("WDW");
  const criticalShare = critical / total;
  const ok = total === TOTAL_WEIGHT && criticalShare >= 0.4 && weightOf("SNAPSHOT") < weightOf("EMPTY");
  return {
    ok,
    total,
    criticalShare,
    detail: `total=${total} criticalShare=${criticalShare.toFixed(3)} SNAPSHOT=${weightOf("SNAPSHOT")} EMPTY=${weightOf("EMPTY")}`,
  };
}
