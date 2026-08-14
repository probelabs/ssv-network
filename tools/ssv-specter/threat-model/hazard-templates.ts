/**
 * SSV Specter — Hazard Templates (Tare HazardTemplates port)
 *
 * Preferred multi-step sketches for top-spice hazards. Templates are domain-
 * legal terminal sequences (sticky grammar) or pen-test angle ids — not free
 * ABI calldata. Extension = new oracle class, not more random walks.
 */

import type { StickyTerminal } from "../sticky-grammar/paths.ts";
import { hazardsByMinSpice, type Hazard } from "./catalog.ts";

export interface HazardTemplate {
  id: string;
  name: string;
  hazardIds: readonly string[];
  /** Sticky terminals when applicable */
  tokens?: readonly StickyTerminal[];
  /** Pen-test angle / campaign ids when not pure sticky */
  angles?: readonly string[];
  hypothesis: string;
  /** Soft-only if true (never alone = High) */
  softOnly?: boolean;
}

export const HAZARD_TEMPLATES: readonly HazardTemplate[] = [
  {
    id: "TPL_STICKY_EMPTY_MIGRATE",
    name: "SSV empty → migrate phantom vUnits (SEC-SSV-05)",
    hazardIds: ["HZ_SEC_SSV_05_PHANTOM_MIGRATE"],
    tokens: ["REG", "EB_HIGH", "MINE", "EMPTY", "MIGRATE", "SNAPSHOT"],
    hypothesis:
      "Sticky explicitVUnits on empty SSV injects phantom ETH operator vUnits on migrate",
  },
  {
    id: "TPL_ETH_EMPTY_RESET",
    name: "ETH empty → re-reg undercharge (SEC-SSV-03)",
    hazardIds: ["HZ_SEC_SSV_03_EB_RESET"],
    tokens: ["REG", "EB_MAX", "MINE", "EMPTY", "REG", "MINE", "SNAPSHOT"],
    hypothesis:
      "ETH empty-remove resets explicit EB; re-register burns fees at implicit 32",
  },
  {
    id: "TPL_STALE_EB_LIQ",
    name: "Stale EB liquidate (SEC-SSV-04)",
    hazardIds: ["HZ_SEC_SSV_04_STALE_LIQ", "HZ_LAZY_ORACLE_DILUTION"],
    tokens: ["REG", "EB_HIGH", "MINE", "WDW", "LIQ", "SNAPSHOT"],
    hypothesis: "Liquidation without fresh root uses stale low EB",
    softOnly: true, // Lazy ops component is soft; untrusted path still KI
  },
  {
    id: "TPL_UPGRADE_FEE_SPAN",
    name: "Pre-upgrade fee request span (SEC-SSV-01)",
    hazardIds: ["HZ_SEC_SSV_01_UPGRADE_FEE"],
    angles: ["KI-SSV-01-UPGRADE-FEE", "campaign-06"],
    hypothesis:
      "OperatorFeeChangeRequest approvalBeginTime > UPGRADE_TIMESTAMP executes as ETH fee",
  },
  {
    id: "TPL_EMPTY_CSSV_ACCRUE",
    name: "Empty cSSV fee orphan (SEC-SSV-02)",
    hazardIds: ["HZ_SEC_SSV_02_EMPTY_CSSV"],
    angles: ["KI-SSV-02-EMPTY-CSSV", "campaign-03", "campaign-06"],
    hypothesis: "Network fee delta with totalCssv==0 never enters accEthPerShare",
  },
  {
    id: "TPL_ORACLE_BOUNDARY",
    name: "Weighted quorum at boundary",
    hazardIds: ["HZ_ORACLE_UNDER_QUORUM", "HZ_ORACLE_MONO_BLOCK"],
    angles: ["ORC-QUORUM-ROOT", "ORC-EB-PROOF", "campaign-04"],
    hypothesis: "Under-quorum cannot finalize; mono block holds",
  },
  {
    id: "TPL_LATTICE_POISON",
    name: "Packing residue on all value entrypoints",
    hazardIds: ["HZ_G0_PACKING_THEFT"],
    angles: ["LAT-DEP", "LAT-FEE", "LAT-STAKE"],
    hypothesis: "Off-lattice wei reverts MaxPrecision; on-lattice accepted",
  },
  {
    id: "TPL_CONSERVATION_WALK",
    name: "Hard G1/G2 conservation after fee-sensitive ops",
    hazardIds: ["HZ_G1_ETH_UNDERFUND", "HZ_G2_CSSV_1_1", "HZ_G6_ACC_MONO"],
    tokens: ["REG", "DEP", "MINE", "WDW", "SNAPSHOT"],
    angles: ["campaign-01", "campaign-03"],
    hypothesis: "Contract ETH ≥ liabilities; cSSV 1:1; acc mono",
  },
  {
    id: "TPL_TWIN_LAZY_HONEST",
    name: "Same seed Honest vs Lazy oracle differential",
    hazardIds: ["HZ_LAZY_ORACLE_DILUTION", "HZ_SEC_SSV_04_STALE_LIQ"],
    angles: ["campaign-09", "twin-policy"],
    hypothesis:
      "Hard conservation both modes; soft divergence only under Lazy → OOS_TRUST",
    softOnly: true,
  },
  {
    id: "TPL_CONTAMINATED_SHARED_OPS",
    name: "Shared operator multi-cluster contamination",
    hazardIds: ["HZ_CROSS_CLUSTER_VUNITS"],
    angles: ["campaign-07", "contaminated"],
    hypothesis: "Concurrent owners on same operatorIds do not leak ethVUnits",
  },
  {
    id: "TPL_STAKE_UNSTAKE_CYCLE",
    name: "Stake / requestUnstake / claim cycle",
    hazardIds: ["HZ_G2_CSSV_1_1", "HZ_CSSV_REENTRANCY"],
    angles: ["campaign-03", "STK-STAKE", "STK-UNSTAKE"],
    hypothesis: "cSSV mint/burn 1:1; no free rewards on reentrancy",
  },
] as const;

export function templateById(id: string): HazardTemplate | undefined {
  return HAZARD_TEMPLATES.find((t) => t.id === id);
}

/** Templates covering hazards with spice ≥ min. */
export function templatesForTopSpice(minSpice = 80): HazardTemplate[] {
  const top = new Set(hazardsByMinSpice(minSpice).map((h) => h.id));
  return HAZARD_TEMPLATES.filter((t) =>
    t.hazardIds.some((id) => top.has(id)),
  );
}

export function templateCoverageReport(hazards: readonly Hazard[]): {
  covered: string[];
  uncovered: string[];
} {
  const linked = new Set(HAZARD_TEMPLATES.flatMap((t) => [...t.hazardIds]));
  const covered: string[] = [];
  const uncovered: string[] = [];
  for (const h of hazards) {
    if (linked.has(h.id) || h.templateId) covered.push(h.id);
    else uncovered.push(h.id);
  }
  return { covered, uncovered };
}
