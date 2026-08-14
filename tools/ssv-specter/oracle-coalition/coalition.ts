/**
 * SSV Specter — Oracle Coalition Engine
 *
 * Oracles share equal cSSV weight slots (quorumBps of BPS). Attack analysis
 * needs *weighted* coalitions, not "pick 3 of 4" fairy tales:
 *   - just-below-quorum should NOT finalize
 *   - just-at-quorum should finalize
 *   - re-vote different root same blockNum (allowed) vs same key (blocked)
 *   - mono blockNum violations
 *   - EB leaf double-hash: keccak(keccak(abi.encode(clusterId, eb)))
 *
 * Outputs adversarial vote schedules for Hardhat / Foundry harnesses.
 */

import { createHash } from "node:crypto";

export interface OracleSlot {
  id: number;
  address: string;
  /** equal split model: each slot has weight BPS/n by default */
  weightBps: number;
}

export interface CoalitionScenario {
  id: string;
  oracles: OracleSlot[];
  quorumBps: number;
  voters: number[]; // oracle ids that vote
  totalWeight: number;
  reachesQuorum: boolean;
  hypothesis: string;
}

export function equalOracleSet(n: number, quorumBps = 7500): OracleSlot[] {
  const w = Math.floor(10000 / n);
  const slots: OracleSlot[] = [];
  let assigned = 0;
  for (let i = 0; i < n; i++) {
    const weightBps = i === n - 1 ? 10000 - assigned : w;
    assigned += weightBps;
    slots.push({
      id: i + 1,
      address: `oracle-${i + 1}`,
      weightBps,
    });
  }
  return slots;
}

export function weightOf(oracles: OracleSlot[], voterIds: number[]): number {
  const set = new Set(voterIds);
  return oracles.filter((o) => set.has(o.id)).reduce((s, o) => s + o.weightBps, 0);
}

/** All non-empty coalitions for small n (2^n - 1). */
export function enumerateCoalitions(
  oracles: OracleSlot[],
  quorumBps: number
): CoalitionScenario[] {
  const n = oracles.length;
  const out: CoalitionScenario[] = [];
  for (let mask = 1; mask < 1 << n; mask++) {
    const voters: number[] = [];
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) voters.push(oracles[i]!.id);
    }
    const totalWeight = weightOf(oracles, voters);
    const reachesQuorum = totalWeight >= quorumBps;
    out.push({
      id: `coalition-mask-${mask}`,
      oracles,
      quorumBps,
      voters,
      totalWeight,
      reachesQuorum,
      hypothesis: reachesQuorum
        ? `Voters ${voters.join(",")} weight ${totalWeight} ≥ quorum ${quorumBps} → root should commit`
        : `Voters ${voters.join(",")} weight ${totalWeight} < quorum ${quorumBps} → propose only, no RootCommitted`,
    });
  }
  return out;
}

/** Boundary coalitions: max below quorum, min at/above quorum. */
export function boundaryCoalitions(
  oracles: OracleSlot[],
  quorumBps: number
): { below: CoalitionScenario | null; atOrAbove: CoalitionScenario | null } {
  const all = enumerateCoalitions(oracles, quorumBps);
  const below = all
    .filter((c) => !c.reachesQuorum)
    .sort((a, b) => b.totalWeight - a.totalWeight)[0] ?? null;
  const atOrAbove = all
    .filter((c) => c.reachesQuorum)
    .sort((a, b) => a.totalWeight - b.totalWeight)[0] ?? null;
  return { below, atOrAbove };
}

/**
 * Double-hash leaf matching OpenZeppelin MerkleProof + SSV convention.
 * Not ethers-dependent so CLI works without Hardhat.
 */
export function ebLeafHash(clusterIdHex: string, effectiveBalanceEth: number): string {
  // Simplified structural mirror — chain tests use ethers AbiCoder.
  // Here we expose the *shape* for offline planning.
  const material = `${clusterIdHex}:${effectiveBalanceEth}`;
  const inner = createHash("sha256").update(material).digest("hex");
  const outer = createHash("sha256").update(Buffer.from(inner, "hex")).digest("hex");
  return "0x" + outer;
}

export interface RootAdversaryPlan {
  id: string;
  steps: string[];
  hypothesis: string;
}

export function rootAdversaryPlans(): RootAdversaryPlan[] {
  return [
    {
      id: "ORC-BELOW-QUORUM",
      steps: [
        "stake cSSV so oracles have weight",
        "2-of-4 commitRoot same (block, root) — below 75%",
        "assert WeightedRootProposed only; latestCommittedBlock unchanged",
      ],
      hypothesis: "Under-quorum must not advance EB root.",
    },
    {
      id: "ORC-MONO-BLOCK",
      steps: [
        "commit root at block B with quorum",
        "attempt commit at block B or B-1",
        "assert revert / no advance",
      ],
      hypothesis: "blockNum must be strictly increasing.",
    },
    {
      id: "ORC-REVOTE-DIFF-ROOT",
      steps: [
        "partial votes for root R1 at block B",
        "same oracles vote R2 at block B (different commitmentKey)",
        "complete quorum on R2",
      ],
      hypothesis: "Different root same blockNum is a different key — allowed by design; ensure no double-count bugs.",
    },
    {
      id: "ORC-EB-OUT-OF-RANGE",
      steps: [
        "commit root with leaf EB=31 or EB=2049",
        "updateClusterBalance with valid merkle for that leaf",
        "assert reject",
      ],
      hypothesis: "EB bounds 32..2048 enforced at consumption, not only off-chain.",
    },
    {
      id: "ORC-STALE-ROOT-LIQ",
      steps: [
        "set high EB, accrue",
        "do NOT update root when EB drops",
        "liquidate using stale low burn perception",
      ],
      hypothesis: "SEC-SSV-04: liquidate does not require latest root.",
    },
  ];
}
