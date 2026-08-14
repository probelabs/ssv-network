/**
 * SSV Specter — Spicy Oracles (Tare SpicyOracles port)
 *
 * Differential / economic oracles for threat-model campaigns.
 *
 * ## Hard-fail policy (only these fail)
 *  1. G* conservation break (delegated to SsvGhostState.checkHard)
 *  2. Untrusted net theft: victim economic claim falls without voluntary
 *     outflow accounting for THAT action window
 *
 * ## Soft metrics (never fail alone)
 *  - fee undercharge bps (shadow vs chain)
 *  - Lazy-oracle dilution bps
 *  - aggregate spiceScore for campaign ranking
 *
 * Spice is *not* Immunefi severity — high spice can be Known KI / trust-gated.
 */

import type { Hazard } from "./catalog.ts";
import { HAZARDS } from "./catalog.ts";
import type { HardCheckResult, SoftCheckResult } from "../ghosts/types.ts";

export const BPS = 10_000n;

/** Compact economic position for a cluster owner / staker / operator. */
export interface Position {
  /** Wallet native ETH */
  eth: bigint;
  /** Wallet SSV token */
  ssv: bigint;
  /** Cluster balance (ETH-denom wei) attributable to this actor */
  clusterBalance: bigint;
  /** cSSV balance */
  cssv: bigint;
  /** Claimable staking ETH rewards */
  pendingEthRewards: bigint;
  /** Operator earnings (if operator) */
  operatorEarnings: bigint;
}

export interface DiffReport {
  victimDelta: bigint; // signed: post - pre economic units
  attackerDelta: bigint;
  untrustedTheftBps: bigint; // 0 if no theft signal
  theftFlag: boolean;
  unexplainedLoss: bigint;
  attackerGain: bigint;
}

export interface SpiceInputs {
  ghostFailures: number;
  untrustedTheftBps: bigint;
  stickyHits: number; // G10/G11 class
  dilutionTrustGatedBps: bigint;
  packingRejects: number;
  oracleBoundaryHits: number;
  conservationBroken: boolean;
}

export interface SpiceScore {
  score: number; // 0–100 hunt interest
  hardFail: boolean;
  softRank: "green" | "low" | "medium" | "high-spice" | "critical-hunt";
  detail: string;
}

/**
 * Approximate economic value in wei-equivalent (ETH + rewards + cluster +
 * operator earnings). SSV token valued at 0 in ETH book (no price oracle) —
 * SSV principal tracked separately for 1:1 cSSV checks.
 */
export function positionValueEth(p: Position): bigint {
  return (
    p.eth +
    p.clusterBalance +
    p.pendingEthRewards +
    p.operatorEarnings
  );
}

/**
 * Assert no untrusted net theft from victim to attacker.
 *
 * Compares pre/post economic claims. `victimVoluntaryOutflow` is the sum of
 * ETH value the victim intentionally moved (deposit, withdraw to self, stake,
 * fee payment, etc.) for THIS action window.
 *
 * Hard-fails (throws) only when victim net loss exceeds voluntary outflow AND
 * attacker gained. Soft DiffReport always returned when no throw.
 */
export function assertNoUntrustedNetTheft(
  victimPre: Position,
  victimPost: Position,
  attackerPre: Position,
  attackerPost: Position,
  victimVoluntaryOutflow: bigint,
  tag = "untagged",
): DiffReport {
  const vPre = positionValueEth(victimPre);
  const vPost = positionValueEth(victimPost);
  const aPre = positionValueEth(attackerPre);
  const aPost = positionValueEth(attackerPost);

  const r: DiffReport = {
    victimDelta: vPost - vPre,
    attackerDelta: aPost - aPre,
    untrustedTheftBps: 0n,
    theftFlag: false,
    unexplainedLoss: 0n,
    attackerGain: 0n,
  };

  const victimLoss = vPre > vPost ? vPre - vPost : 0n;
  const unexplained =
    victimLoss > victimVoluntaryOutflow
      ? victimLoss - victimVoluntaryOutflow
      : 0n;
  const attackerGain = aPost > aPre ? aPost - aPre : 0n;

  r.unexplainedLoss = unexplained;
  r.attackerGain = attackerGain;

  if (unexplained > 0n && attackerGain > 0n) {
    const stolen = unexplained < attackerGain ? unexplained : attackerGain;
    r.untrustedTheftBps =
      vPre === 0n ? BPS : (stolen * BPS) / vPre;
    if (r.untrustedTheftBps === 0n && stolen > 0n) r.untrustedTheftBps = 1n;
    r.theftFlag = true;
    throw new Error(
      `SpicyOracles: untrusted net theft @ ${tag} ` +
        `(unexplained=${unexplained} attackerGain=${attackerGain} bps=${r.untrustedTheftBps})`,
    );
  }

  return r;
}

/**
 * Soft measure: shadow fee burn vs chain fee burn undercharge bps.
 * Never fails alone — returns 0 when shadowBurn <= chainBurn (overcharge OK for soft).
 */
export function softUnderchargeBps(
  shadowBurn: bigint,
  chainBurn: bigint,
): bigint {
  if (shadowBurn <= chainBurn) return 0n;
  if (shadowBurn === 0n) return 0n;
  return ((shadowBurn - chainBurn) * BPS) / shadowBurn;
}

/**
 * Soft dilution: Lazy view liquidatable threshold lower than Honest (ops lag).
 * bps of honest threshold.
 */
export function softLazyDilutionBps(
  honestThreshold: bigint,
  lazyThreshold: bigint,
): bigint {
  if (honestThreshold <= lazyThreshold) return 0n;
  if (honestThreshold === 0n) return 0n;
  return ((honestThreshold - lazyThreshold) * BPS) / honestThreshold;
}

/**
 * Aggregate spice score for campaign ranking (not severity).
 */
export function scoreSpice(inputs: SpiceInputs): SpiceScore {
  if (inputs.conservationBroken || inputs.ghostFailures > 0) {
    return {
      score: 100,
      hardFail: true,
      softRank: "critical-hunt",
      detail: `hard: ghostFailures=${inputs.ghostFailures} conservationBroken=${inputs.conservationBroken}`,
    };
  }
  if (inputs.untrustedTheftBps > 0n) {
    return {
      score: 100,
      hardFail: true,
      softRank: "critical-hunt",
      detail: `hard: untrustedTheftBps=${inputs.untrustedTheftBps}`,
    };
  }

  // Soft composite 0–99
  let score = 0;
  score += Math.min(30, inputs.stickyHits * 10);
  score += Math.min(
    25,
    Number(inputs.dilutionTrustGatedBps > 500n ? 25n : inputs.dilutionTrustGatedBps / 20n),
  );
  score += Math.min(15, inputs.packingRejects * 5);
  score += Math.min(20, inputs.oracleBoundaryHits * 10);

  let softRank: SpiceScore["softRank"] = "green";
  if (score >= 70) softRank = "high-spice";
  else if (score >= 40) softRank = "medium";
  else if (score >= 15) softRank = "low";

  return {
    score,
    hardFail: false,
    softRank,
    detail: `soft score=${score} sticky=${inputs.stickyHits} dilBps=${inputs.dilutionTrustGatedBps}`,
  };
}

/**
 * Combine ghost hard + soft with optional theft check into a campaign gate.
 * Hard fail if ghost fails OR theft throws (caller catches).
 */
export function campaignOracleGate(
  hard: HardCheckResult,
  soft: SoftCheckResult,
  spice: SpiceScore,
): { pass: boolean; reason: string } {
  if (!hard.ok) {
    return { pass: false, reason: `ghost hard: ${hard.failures.join("; ")}` };
  }
  if (spice.hardFail) {
    return { pass: false, reason: `spice hard: ${spice.detail}` };
  }
  // Soft hits never alone fail
  return {
    pass: true,
    reason: `ok softHits=${soft.hits.length} spice=${spice.score}/${spice.softRank}`,
  };
}

/** Top hazards that should have forced CX or campaign cover. */
export function huntPriorityHazards(minSpice = 80): Hazard[] {
  return HAZARDS.filter((h) => h.spiceRank >= minSpice).sort(
    (a, b) => b.spiceRank - a.spiceRank,
  );
}
