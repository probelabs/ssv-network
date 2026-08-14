/**
 * SSV Specter — Instrument Coupling Bus
 *
 * Composes a *small* cross-product of specialized instruments into scenario cards:
 *   precision lattice residue × sticky-grammar path × oracle-boundary flag
 *
 * Cap ≤5 composed scenarios — never the infinite residue×path×coalition grid
 * (ADHD trap: unscoped combinatorics). Offline cards feed Hardhat campaigns;
 * live binding exercises deposit/lattice amount + one sticky observation.
 */

import {
  protocolLattices,
  type LatticePoint,
  type EntrypointLattice,
} from "../precision-lattice/lattice.ts";
import {
  CANONICAL_STICKY_PATHS,
  type StickyPath,
  type StickyTerminal,
} from "../sticky-grammar/paths.ts";
import {
  equalOracleSet,
  boundaryCoalitions,
  type CoalitionScenario,
} from "../oracle-coalition/coalition.ts";

export type OracleBoundaryFlag = "below_quorum" | "at_quorum";

export interface LatticePick {
  entrypoint: string;
  scale: "ETH" | "SSV";
  value: bigint;
  residue: bigint;
  packingOk: boolean;
  label: string;
}

export interface StickyPick {
  pathId: string;
  tokens: StickyTerminal[];
  relatedKI: string[];
  hypothesis: string;
}

export interface OracleBoundaryPick {
  flag: OracleBoundaryFlag;
  quorumBps: number;
  totalWeight: number;
  voters: number[];
  reachesQuorum: boolean;
  hypothesis: string;
}

/** Offline scenario card — JSON-serializable except bigints (use toScenarioCardJson). */
export interface ScenarioCard {
  id: string;
  lattice: LatticePick;
  sticky: StickyPick;
  oracleBoundary: OracleBoundaryPick;
  /** One-line coupled hypothesis */
  hypothesis: string;
  /** Related known issues (union of instruments) */
  relatedKI: string[];
}

const DEFAULT_MAX = 5;
const DEFAULT_QUORUM_BPS = 7500;

function pickDepositLattice(): LatticePick {
  const lattices = protocolLattices();
  const deposit =
    lattices.find((L: EntrypointLattice) => L.entrypoint.includes("deposit(ETH)")) ??
    lattices[0]!;
  // Prefer a packing-ok nominal residue and one off-pack for diversity via callers
  const okPoint =
    deposit.points.find((p: LatticePoint) => p.packingOk && p.value >= 10n ** 15n) ??
    deposit.points.find((p: LatticePoint) => p.packingOk && p.value > 0n) ??
    deposit.points[0]!;
  return {
    entrypoint: deposit.entrypoint,
    scale: deposit.scale,
    value: okPoint.value,
    residue: okPoint.residue,
    packingOk: okPoint.packingOk,
    label: okPoint.label,
  };
}

function pickOffPackEthLattice(): LatticePick {
  const lattices = protocolLattices();
  const deposit =
    lattices.find((L: EntrypointLattice) => L.entrypoint.includes("deposit(ETH)")) ??
    lattices[0]!;
  const bad =
    deposit.points.find((p: LatticePoint) => !p.packingOk && p.value > 0n) ??
    deposit.points.find((p: LatticePoint) => !p.packingOk) ??
    deposit.points[0]!;
  return {
    entrypoint: deposit.entrypoint,
    scale: deposit.scale,
    value: bad.value,
    residue: bad.residue,
    packingOk: bad.packingOk,
    label: bad.label,
  };
}

function stickyByKi(ki: string): StickyPath {
  return (
    CANONICAL_STICKY_PATHS.find((p) => p.relatedKI?.includes(ki)) ??
    CANONICAL_STICKY_PATHS[0]!
  );
}

function toStickyPick(path: StickyPath): StickyPick {
  return {
    pathId: path.id,
    tokens: [...path.tokens],
    relatedKI: [...(path.relatedKI ?? [])],
    hypothesis: path.hypothesis,
  };
}

function boundaryPick(
  flag: OracleBoundaryFlag,
  quorumBps = DEFAULT_QUORUM_BPS,
): OracleBoundaryPick {
  const oracles = equalOracleSet(4, quorumBps);
  const { below, atOrAbove } = boundaryCoalitions(oracles, quorumBps);
  const c: CoalitionScenario =
    flag === "below_quorum"
      ? below ??
        ({
          id: "empty-below",
          oracles,
          quorumBps,
          voters: [],
          totalWeight: 0,
          reachesQuorum: false,
          hypothesis: "no voters",
        } as CoalitionScenario)
      : atOrAbove ??
        ({
          id: "empty-at",
          oracles,
          quorumBps,
          voters: oracles.map((o) => o.id),
          totalWeight: 10000,
          reachesQuorum: true,
          hypothesis: "full set",
        } as CoalitionScenario);

  return {
    flag,
    quorumBps,
    totalWeight: c.totalWeight,
    voters: [...c.voters],
    reachesQuorum: c.reachesQuorum,
    hypothesis: c.hypothesis,
  };
}

/**
 * Compose up to `max` scenario cards coupling lattice × sticky × oracle boundary.
 * Deterministic ordering; never expands to full grid.
 */
export function composeScenarioCards(max = DEFAULT_MAX): ScenarioCard[] {
  const cap = Math.min(Math.max(1, max), DEFAULT_MAX);
  const templates: Array<{
    lattice: LatticePick;
    sticky: StickyPath;
    boundary: OracleBoundaryFlag;
    tag: string;
  }> = [
    {
      tag: "deposit-ok×ssv05×below",
      lattice: pickDepositLattice(),
      sticky: stickyByKi("SEC-SSV-05"),
      boundary: "below_quorum",
    },
    {
      tag: "deposit-ok×ssv03×at",
      lattice: pickDepositLattice(),
      sticky: stickyByKi("SEC-SSV-03"),
      boundary: "at_quorum",
    },
    {
      tag: "deposit-ok×ssv04×below",
      lattice: pickDepositLattice(),
      sticky: stickyByKi("SEC-SSV-04"),
      boundary: "below_quorum",
    },
    {
      tag: "deposit-offpack×ssv05×at",
      lattice: pickOffPackEthLattice(),
      sticky: stickyByKi("SEC-SSV-05"),
      boundary: "at_quorum",
    },
    {
      tag: "deposit-ok×double-empty×below",
      lattice: pickDepositLattice(),
      sticky:
        CANONICAL_STICKY_PATHS.find((p) => p.id.includes("DOUBLE-EMPTY")) ??
        stickyByKi("SEC-SSV-05"),
      boundary: "below_quorum",
    },
  ];

  const cards: ScenarioCard[] = [];
  for (let i = 0; i < Math.min(cap, templates.length); i++) {
    const t = templates[i]!;
    const sticky = toStickyPick(t.sticky);
    const oracleBoundary = boundaryPick(t.boundary);
    const relatedKI = [...new Set([...sticky.relatedKI])];
    if (t.boundary === "below_quorum" || t.boundary === "at_quorum") {
      // oracle boundary couples with SEC-SSV-04-shaped liq paths when sticky says so
      if (sticky.relatedKI.includes("SEC-SSV-04")) relatedKI.push("SEC-SSV-04");
    }
    cards.push({
      id: `COUPLE-${i + 1}-${t.tag}`,
      lattice: t.lattice,
      sticky,
      oracleBoundary,
      relatedKI,
      hypothesis:
        `Lattice ${t.lattice.label} (packOk=${t.lattice.packingOk}) × ` +
        `sticky ${sticky.pathId} [${sticky.tokens.join("→")}] × ` +
        `oracle ${oracleBoundary.flag} (w=${oracleBoundary.totalWeight}/${oracleBoundary.quorumBps}). ` +
        sticky.hypothesis,
    });
  }
  return cards;
}

/** JSON-safe card (bigints → strings). */
export function toScenarioCardJson(card: ScenarioCard): Record<string, unknown> {
  return {
    id: card.id,
    lattice: {
      ...card.lattice,
      value: card.lattice.value.toString(),
      residue: card.lattice.residue.toString(),
    },
    sticky: card.sticky,
    oracleBoundary: card.oracleBoundary,
    hypothesis: card.hypothesis,
    relatedKI: card.relatedKI,
  };
}

export function scenarioCardsJson(max = DEFAULT_MAX): string {
  return JSON.stringify(composeScenarioCards(max).map(toScenarioCardJson), null, 2);
}

/** True if card's lattice amount is safe for a live ETH deposit attempt. */
export function isLiveDepositCandidate(card: ScenarioCard): boolean {
  return (
    card.lattice.scale === "ETH" &&
    card.lattice.packingOk &&
    card.lattice.value > 0n &&
    card.lattice.entrypoint.includes("deposit")
  );
}

/**
 * Minimal sticky "interpret" plan for live hooks: first actionable tokens only.
 * Full token→tx binding is a follow-on; campaign uses deposit + one sticky watch.
 */
export function stickyLiveSteps(card: ScenarioCard): StickyTerminal[] {
  // Prefer a short prefix ending at first SNAPSHOT or MIGRATE if present early
  const tokens = card.sticky.tokens;
  const cut = Math.min(tokens.length, 4);
  return tokens.slice(0, cut);
}
