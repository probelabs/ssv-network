/**
 * SSV Specter — Sticky-State Path Grammar
 *
 * SEC-SSV-03 and SEC-SSV-05 live in a thin region of the state space:
 * empty validator sets, dual-denomination residual EB, migrate after empty.
 *
 * Generic random fuzz rarely hits these sequences. This grammar *only*
 * generates paths that stress sticky EB / phantom vUnits / reset-to-implicit.
 *
 * Production symbols (terminals):
 *   REG, REM, BULK_REM, DEP, WDW, LIQ, REACT, MIGRATE, EB_UP, FEE_EXEC, MINE
 */

export type StickyTerminal =
  | "REG" // register one validator
  | "REM" // remove one validator
  | "EMPTY" // remove until validatorCount==0
  | "DEP"
  | "WDW"
  | "LIQ"
  | "REACT"
  | "MIGRATE" // SSV → ETH
  | "EB_HIGH" // updateClusterBalance with high EB (64..2048)
  | "EB_MAX"
  | "MINE" // advance blocks to accrue
  | "SNAPSHOT"; // record shadow + chain observation

export interface StickyPath {
  id: string;
  tokens: StickyTerminal[];
  hypothesis: string;
  relatedKI?: string[];
  /** Expected interesting observation if bug present */
  watch: string[];
}

/**
 * Hand-authored high-value skeletons (always run).
 */
export const CANONICAL_STICKY_PATHS: StickyPath[] = [
  {
    id: "STICKY-SSV-EMPTY-MIGRATE-PHANTOM",
    tokens: ["REG", "EB_HIGH", "MINE", "EMPTY", "MIGRATE", "SNAPSHOT"],
    hypothesis:
      "SSV empty-remove leaves sticky explicit vUnits; migrate injects phantom operator/DAO deviation (SEC-SSV-05).",
    relatedKI: ["SEC-SSV-05"],
    watch: ["operatorEthVUnits", "daoEarnings", "clusterEB.vUnits"],
  },
  {
    id: "STICKY-ETH-EMPTY-RESET-UNDERCHARGE",
    tokens: ["REG", "EB_MAX", "MINE", "EMPTY", "REG", "MINE", "SNAPSHOT"],
    hypothesis:
      "ETH empty-remove resets explicit EB to implicit 32; re-register undercharges fees (SEC-SSV-03).",
    relatedKI: ["SEC-SSV-03"],
    watch: ["feeBurn", "explicitVUnits", "implicitBaseline"],
  },
  {
    id: "STICKY-LIQ-STALE-EB",
    tokens: ["REG", "EB_HIGH", "MINE", "WDW", "LIQ", "SNAPSHOT"],
    hypothesis:
      "Liquidation without fresh root may use stale low EB (SEC-SSV-04) — underpay period fees.",
    relatedKI: ["SEC-SSV-04"],
    watch: ["liquidatable", "vUnitsAtLiq"],
  },
  {
    id: "STICKY-MIGRATE-THEN-EMPTY",
    tokens: ["REG", "EB_HIGH", "MIGRATE", "MINE", "EMPTY", "SNAPSHOT"],
    hypothesis: "ETH path after migrate should clear sticky units on empty; residual is bug.",
    relatedKI: ["SEC-SSV-05", "SEC-SSV-03"],
    watch: ["operatorEthVUnits", "clusterEB"],
  },
  {
    id: "STICKY-DOUBLE-EMPTY-CYCLE",
    tokens: ["REG", "EB_HIGH", "EMPTY", "REG", "EB_MAX", "EMPTY", "MIGRATE", "SNAPSHOT"],
    hypothesis: "Two empty cycles with escalating EB maximize sticky residual before migrate.",
    relatedKI: ["SEC-SSV-05"],
    watch: ["phantomVUnits"],
  },
  {
    id: "STICKY-REACT-STALE-EB",
    tokens: ["REG", "EB_HIGH", "LIQ", "REACT", "MINE", "SNAPSHOT"],
    hypothesis:
      "Reactivate with stale high EB: solvency checked on stale snapshot; first post-react EB update may auto-liq.",
    watch: ["active", "autoLiquidated", "balanceVsThreshold"],
  },
];

/**
 * Expand grammar productions into more paths (bounded).
 * Production: STRESS ::= (REG EB_HIGH MINE)+ EMPTY (MIGRATE|REG MINE)
 */
export function expandStickyGrammar(maxPaths = 32): StickyPath[] {
  const out = [...CANONICAL_STICKY_PATHS];
  const ebChoices: StickyTerminal[] = ["EB_HIGH", "EB_MAX"];
  const postEmpty: StickyTerminal[][] = [
    ["MIGRATE", "SNAPSHOT"],
    ["REG", "MINE", "SNAPSHOT"],
    ["MIGRATE", "MINE", "SNAPSHOT"],
    ["REG", "EB_HIGH", "EMPTY", "MIGRATE", "SNAPSHOT"],
  ];

  let n = 0;
  for (const eb of ebChoices) {
    for (const cycles of [1, 2, 3]) {
      for (const tail of postEmpty) {
        if (out.length >= maxPaths) return out;
        const tokens: StickyTerminal[] = [];
        for (let c = 0; c < cycles; c++) {
          tokens.push("REG", eb, "MINE");
        }
        tokens.push("EMPTY", ...tail);
        out.push({
          id: `GEN-STICKY-c${cycles}-${eb}-${n++}`,
          tokens,
          hypothesis: `Generated sticky stress: ${cycles}×(REG·${eb}·MINE) then EMPTY→${tail.join("·")}`,
          relatedKI: ["SEC-SSV-03", "SEC-SSV-05"],
          watch: ["clusterEB", "operatorEthVUnits", "feeBurn"],
        });
      }
    }
  }
  return out.slice(0, maxPaths);
}

export function pathToString(p: StickyPath): string {
  return `${p.id}: ${p.tokens.join(" → ")}`;
}
