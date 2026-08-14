/**
 * SSV Specter — Threat Catalog (Tare ThreatCatalog port)
 *
 * First-class hazard registry for SSV v2 (dual denom · sticky EB · packing ·
 * weighted oracle · staking cSSV). Spice is *not* Immunefi/Sherlock severity.
 * Spice ranks hunt priority for untrusted-root value transfer / conservation
 * breaks. Known issues and trust-gated residuals can score high spice without
 * inventing product Highs.
 *
 * Catalog size target: 20–28 append-only hazards. Do not expand infinitely —
 * new rows require retiring or refining an existing residual class.
 *
 * Spice ≠ severity. Soft Lazy-oracle undercharge alone never becomes High.
 */

export type ActorClass =
  | "Untrusted" // permissionless / cluster-owner / liquidator without special trust
  | "SemiTrusted" // operator-owner voluntary fee/whitelist; staker; single oracle
  | "Trusted"; // DAO owner, majority oracle quorum, upgrade admin

export type ImpactClass =
  | "ConservationBreak" // hard G* / shadow identity break
  | "UntrustedValueTheft" // value leaves victim without their voluntary grant for THAT action
  | "CrossUserGrief" // temporary freeze / DoS of other users' capital path
  | "DilutionTrustGated" // Lazy oracle / ops lag / trust residual (soft)
  | "SelfHarm" // victim self-inflicted (bad fee declare, whitelist)
  | "KnownKI"; // SEC-SSV-* / prior residual — refile only with new root

export interface Hazard {
  /** Stable id e.g. HZ_STICKY_MIGRATE_PHANTOM */
  id: string;
  name: string;
  actor: ActorClass;
  preconditions: string;
  impact: ImpactClass;
  /** 0–100 hunt interest if triggered; not severity */
  spiceRank: number;
  /** Residual / KI / proof id link */
  residualLink: string;
  /** Preferred multi-step sketch id (hazard-templates) */
  templateId?: string;
  /** Specter instruments that can surface this hazard */
  instruments: readonly string[];
}

/**
 * Append-only SSV hazard registry.
 * Seed: SEC-SSV-01..05 + packing + quorum + dual-book + staking conservation.
 */
export const HAZARDS: readonly Hazard[] = [
  // ─── Ship KIs (high spice, KnownKI) ────────────────────────────────
  {
    id: "HZ_SEC_SSV_01_UPGRADE_FEE",
    name: "Pre-upgrade fee request executes as ETH post-migration",
    actor: "SemiTrusted",
    preconditions:
      "OperatorFeeChangeRequest with approvalBeginTime > UPGRADE_TIMESTAMP survives upgrade",
    impact: "KnownKI",
    spiceRank: 88,
    residualLink: "SEC-SSV-01 / R-sec-ssv-01-upgrade-fee",
    templateId: "TPL_UPGRADE_FEE_SPAN",
    instruments: ["campaign-06", "anti-fuzzer-H3"],
  },
  {
    id: "HZ_SEC_SSV_02_EMPTY_CSSV",
    name: "Empty cSSV supply orphans network fee from accEthPerShare",
    actor: "Untrusted",
    preconditions: "totalCSSVSupply == 0 while network fees accrue",
    impact: "KnownKI",
    spiceRank: 72,
    residualLink: "SEC-SSV-02 / R-sec-ssv-02-empty-cssv",
    templateId: "TPL_EMPTY_CSSV_ACCRUE",
    instruments: ["ghost-G12", "campaign-03", "campaign-06"],
  },
  {
    id: "HZ_SEC_SSV_03_EB_RESET",
    name: "ETH empty-remove resets explicit EB → fee undercharge",
    actor: "Untrusted",
    preconditions: "ETH cluster EMPTY then re-REG without oracle re-report",
    impact: "KnownKI",
    spiceRank: 94,
    residualLink: "SEC-SSV-03 / R-sec-ssv-03-eb-reset",
    templateId: "TPL_ETH_EMPTY_RESET",
    instruments: ["sticky-grammar", "cx-03", "twin-world", "ghost-G10"],
  },
  {
    id: "HZ_SEC_SSV_04_STALE_LIQ",
    name: "liquidate without latest EB root (stale low EB)",
    actor: "Untrusted",
    preconditions: "Pending high-EB root not committed; liquidator acts",
    impact: "KnownKI",
    spiceRank: 80,
    residualLink: "SEC-SSV-04 / R-sec-ssv-04-stale-liq",
    templateId: "TPL_STALE_EB_LIQ",
    instruments: ["twin-policy", "sticky-LIQ-STALE", "campaign-09"],
  },
  {
    id: "HZ_SEC_SSV_05_PHANTOM_MIGRATE",
    name: "SSV sticky EB + empty migrate injects phantom ETH vUnits",
    actor: "Untrusted",
    preconditions: "SSV EMPTY with sticky explicitVUnits then MIGRATE",
    impact: "KnownKI",
    spiceRank: 96,
    residualLink: "SEC-SSV-05 / R-sec-ssv-05-phantom-migrate",
    templateId: "TPL_STICKY_EMPTY_MIGRATE",
    instruments: ["sticky-grammar", "cx-05", "twin-world", "ghost-G11"],
  },

  // ─── Hard conservation / packing ───────────────────────────────────
  {
    id: "HZ_G1_ETH_UNDERFUND",
    name: "Contract ETH < Σ(cluster + op + network + pending stake)",
    actor: "Untrusted",
    preconditions: "Any fee/withdraw/liquidate/claim path mutates books",
    impact: "ConservationBreak",
    spiceRank: 99,
    residualLink: "R-specter-domain-conservation",
    templateId: "TPL_CONSERVATION_WALK",
    instruments: ["ghost-G1", "shadow-diff", "campaign-01"],
  },
  {
    id: "HZ_G0_PACKING_THEFT",
    name: "Fee path accepts off-lattice wei (MaxPrecision bypass)",
    actor: "Untrusted",
    preconditions: "deposit/fee/stake with residue % ETH_DEDUCTED or SSV_DEDUCTED",
    impact: "ConservationBreak",
    spiceRank: 90,
    residualLink: "R-precision-lattice-entrypoints",
    templateId: "TPL_LATTICE_POISON",
    instruments: ["precision-lattice", "ghost-G0"],
  },
  {
    id: "HZ_G2_CSSV_1_1",
    name: "cSSV supply ≠ staked principal (free mint / burn desync)",
    actor: "Untrusted",
    preconditions: "stake / unstake / transfer hooks",
    impact: "ConservationBreak",
    spiceRank: 95,
    residualLink: "R-specter-domain-conservation",
    templateId: "TPL_STAKE_UNSTAKE_CYCLE",
    instruments: ["ghost-G2", "campaign-03"],
  },
  {
    id: "HZ_G6_ACC_MONO",
    name: "accEthPerShare decreases with positive cSSV supply",
    actor: "Untrusted",
    preconditions: "syncFees / claim / transfer after fee accrual",
    impact: "ConservationBreak",
    spiceRank: 85,
    residualLink: "R-specter-domain-conservation",
    instruments: ["ghost-G6", "campaign-03"],
  },
  {
    id: "HZ_DUAL_DENOM_MUTEX",
    name: "Same cluster hash active on SSV and ETH books simultaneously",
    actor: "Untrusted",
    preconditions: "migrate / deposit path dual-book race",
    impact: "ConservationBreak",
    spiceRank: 78,
    residualLink: "R-specter-domain-conservation",
    instruments: ["ghost-G5", "asymmetry-matrix", "campaign-07"],
  },

  // ─── Oracle / quorum ───────────────────────────────────────────────
  {
    id: "HZ_ORACLE_UNDER_QUORUM",
    name: "Under-quorum coalition finalizes root",
    actor: "SemiTrusted",
    preconditions: "cSSV-weighted votes < quorumBps",
    impact: "UntrustedValueTheft",
    spiceRank: 92,
    residualLink: "R-oracle-quorum-boundary",
    templateId: "TPL_ORACLE_BOUNDARY",
    instruments: ["oracle-coalition", "campaign-04", "anti-fuzzer-H1"],
  },
  {
    id: "HZ_ORACLE_MONO_BLOCK",
    name: "commitRoot accepts non-monotonic block number",
    actor: "SemiTrusted",
    preconditions: "oracle proposes blockNum <= latestCommittedBlock",
    impact: "ConservationBreak",
    spiceRank: 87,
    residualLink: "R-oracle-quorum-boundary",
    instruments: ["oracle-coalition", "campaign-04"],
  },
  {
    id: "HZ_ORACLE_EB_BOUNDS",
    name: "EB outside [32, 2048] ETH/validator accepted",
    actor: "SemiTrusted",
    preconditions: "malformed Merkle leaf effective balance",
    impact: "ConservationBreak",
    spiceRank: 84,
    residualLink: "R-oracle-quorum-boundary",
    instruments: ["campaign-04", "sticky-EB_MAX"],
  },

  // ─── Trust-gated soft (high spice, not High alone) ─────────────────
  {
    id: "HZ_LAZY_ORACLE_DILUTION",
    name: "Lazy oracle skip inside freshness → fee undercharge (soft)",
    actor: "Trusted",
    preconditions: "Ops skip commitRoot inside window; liquidator/fee uses stale EB",
    impact: "DilutionTrustGated",
    spiceRank: 70,
    residualLink: "SEC-SSV-04 / OOS_TRUST",
    templateId: "TPL_TWIN_LAZY_HONEST",
    instruments: ["twin-policy", "campaign-09"],
  },
  {
    id: "HZ_SOFT_UNDERBURN",
    name: "Contract ETH >> liabilities (orphan watermark soft)",
    actor: "Untrusted",
    preconditions: "Fee under-collection or donation into contract",
    impact: "DilutionTrustGated",
    spiceRank: 45,
    residualLink: "R-specter-domain-conservation",
    instruments: ["ghost-G13"],
  },

  // ─── Operator / approval-class ──────────────────────────────────────
  {
    id: "HZ_OPERATOR_FEE_FOOTGUN",
    name: "Operator voluntary fee spike / whitelist self-harm",
    actor: "SemiTrusted",
    preconditions: "Operator owner declares extreme fee or bad whitelist",
    impact: "SelfHarm",
    spiceRank: 40,
    residualLink: "APPROVAL_CLASS",
    instruments: ["campaign-02"],
  },
  {
    id: "HZ_OP_SET_SHAPE",
    name: "Illegal operator set size (not 4..13 or n%3!=1)",
    actor: "Untrusted",
    preconditions: "registerValidator with malformed operatorIds",
    impact: "ConservationBreak",
    spiceRank: 65,
    residualLink: "R-specter-domain-conservation",
    instruments: ["ghost-G4", "campaign-05"],
  },

  // ─── Composition / contamination ───────────────────────────────────
  {
    id: "HZ_CROSS_CLUSTER_VUNITS",
    name: "Shared-operator multi-cluster ethVUnits leak",
    actor: "Untrusted",
    preconditions: "Two owners, same operatorIds, concurrent EB/remove/migrate",
    impact: "UntrustedValueTheft",
    spiceRank: 82,
    residualLink: "anti-fuzzer-H4",
    templateId: "TPL_CONTAMINATED_SHARED_OPS",
    instruments: ["contaminated", "campaign-07", "anti-fuzzer-H4"],
  },
  {
    id: "HZ_CSSV_REENTRANCY",
    name: "cSSV transfer-hook reentrancy mid-reward settle",
    actor: "Untrusted",
    preconditions: "Hostile receiver on claimEthRewards × transfer",
    impact: "UntrustedValueTheft",
    spiceRank: 86,
    residualLink: "anti-fuzzer-H5",
    instruments: ["campaign-03", "anti-fuzzer-H5"],
  },
  {
    id: "HZ_ASYMMETRY_ONE_SIDE",
    name: "Fix landed on SSV path only (or ETH only)",
    actor: "Untrusted",
    preconditions: "Dual-module change without matrix row alignment",
    impact: "ConservationBreak",
    spiceRank: 75,
    residualLink: "R-specter-domain-conservation",
    instruments: ["asymmetry-matrix", "campaign-05", "campaign-08"],
  },

  // ─── Fee index / network ───────────────────────────────────────────
  {
    id: "HZ_NETWORK_FEE_INDEX_DRIFT",
    name: "networkFeeIndex vs cluster.networkFeeIndex desync undercharge",
    actor: "Untrusted",
    preconditions: "Long mine without deposit/withdraw settle",
    impact: "DilutionTrustGated",
    spiceRank: 68,
    residualLink: "R-specter-domain-conservation",
    instruments: ["shadow-diff", "campaign-01"],
  },
  {
    id: "HZ_MAINNET_FEE_DUST",
    name: "Packed fee dust across many ops × blocks (fork-only)",
    actor: "Untrusted",
    preconditions: "Mainnet fee params + multi-operator long run",
    impact: "DilutionTrustGated",
    spiceRank: 55,
    residualLink: "anti-fuzzer-H2",
    instruments: ["anti-fuzzer-H2", "fork"],
  },
] as const;

export const CATALOG_SIZE = HAZARDS.length;

export function hazardById(id: string): Hazard | undefined {
  return HAZARDS.find((h) => h.id === id);
}

export function hazardsByImpact(impact: ImpactClass): Hazard[] {
  return HAZARDS.filter((h) => h.impact === impact);
}

export function hazardsByMinSpice(min: number): Hazard[] {
  return HAZARDS.filter((h) => h.spiceRank >= min).sort(
    (a, b) => b.spiceRank - a.spiceRank,
  );
}

export function topSpice(n = 8): Hazard[] {
  return [...HAZARDS].sort((a, b) => b.spiceRank - a.spiceRank).slice(0, n);
}

/** Hard-fail impacts that must never be soft-only. */
export function hardImpacts(): ImpactClass[] {
  return ["ConservationBreak", "UntrustedValueTheft"];
}

export function catalogReportMd(): string {
  const lines = [
    "# SSV Specter — Threat Catalog",
    "",
    `Catalog size: **${CATALOG_SIZE}** (append-only). Spice ≠ severity.`,
    "",
    "| Spice | ID | Actor | Impact | Residual |",
    "|------:|----|-------|--------|----------|",
    ...[...HAZARDS]
      .sort((a, b) => b.spiceRank - a.spiceRank)
      .map(
        (h) =>
          `| ${h.spiceRank} | \`${h.id}\` | ${h.actor} | ${h.impact} | ${h.residualLink} |`,
      ),
    "",
    "## Hard vs soft discipline",
    "",
    "- **Hard:** ConservationBreak, UntrustedValueTheft → CI fail / finding",
    "- **Soft:** DilutionTrustGated, SelfHarm, KnownKI refile → telemetry / residual park",
    "- **Never invent Highs** from soft Lazy-oracle undercharge alone",
    "",
  ];
  return lines.join("\n");
}
