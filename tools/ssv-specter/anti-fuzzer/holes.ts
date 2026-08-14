/**
 * Structural anti-fuzzer holes — what Specter / pen-test cannot see well by design.
 *
 * Cap: ≤5 holes. Green sticky/campaign grammar ≠ full protocol coverage.
 * Each hole maps to a forced specialized suite (see forced-suites.ts) that MUST
 * run in CI fast tier or as an explicitly documented specialized job.
 *
 * TARE port: anti_fuzzer README + ANTI-FUZZER-STRUCTURAL-HOLES.md (≤5).
 */

export type StructuralHole = {
  /** Stable hole id (H1..H5). */
  id: string;
  /** One-line description of the unreachable surface. */
  description: string;
  /** Why the main walker / harness grammar cannot enter this state. */
  why_invisible: string;
  /**
   * Repo-relative path to the specialized test/campaign that covers this hole.
   * Validated by test/pentest/validation/anti-fuzzer-holes.test.ts (file must exist).
   */
  forced_suite: string;
  /**
   * Non-empty reopen condition: when to re-expand grammar or re-audit the hole
   * (residual closed, harness gains surface, mainnet config change, etc.).
   */
  reopen_if: string;
};

/**
 * Exactly the structural holes Specter/pen-test cannot claim.
 * Length is enforced by validation: 1 ≤ length ≤ 5.
 */
export const HOLES: StructuralHole[] = [
  {
    id: "H1_COMMIT_ROOT_FULL_NETWORK",
    description:
      "Full SSVNetwork commitRoot under harness-only worlds (strict oracle path)",
    why_invisible:
      "ClustersWorld/DaoWorld expose mockSetEBRoot/mockSetOracle only. SPECTER_STRICT " +
      "refuses mock shortcuts for ORC-QUORUM-ROOT / ORC-EB-PROOF and skips unless the world " +
      "has full SSVNetwork (replaceOracle + stake + commitRoot). Sticky grammar and most " +
      "campaigns never spin a multi-oracle weighted quorum on production modules.",
    forced_suite: "test/integration/SSVNetwork/commitRootUpdateClusterBalance.test.ts",
    reopen_if:
      "Harness worlds grow a real full-network fixture used under SPECTER_STRICT without " +
      "skipping, or campaign 04 stops exercising production commitRoot/EB proof paths.",
  },
  {
    id: "H2_MAINNET_FORK_FEE_DUST",
    description:
      "Mainnet fork multi-block fee dust accumulation across many operators",
    why_invisible:
      "Local harnesses zero ethNetworkFee, use short mine windows, and cap composition " +
      "cells. They never accumulate packed ETH fee dust across dozens of operators × " +
      "thousands of blocks against live mainnet packing/rounding residues.",
    forced_suite: "test/forked/v2.0.0/fullIntegrationForked.test.ts",
    reopen_if:
      "Mainnet fee params or packing scales change, operator count distribution shifts " +
      "materially, or a non-fork multi-operator dust lattice is added to Specter and " +
      "claims mainnet equivalence.",
  },
  {
    id: "H3_PRE_UPGRADE_FEE_REQUEST_SPAN",
    description:
      "Pre-upgrade OperatorFeeChangeRequest spanning live UPGRADE_TIMESTAMP (SEC-SSV-01)",
    why_invisible:
      "Default pen-test operator worlds start post-v2 with empty fee-request maps. " +
      "SEC-SSV-01 needs a time-travel fixture: UPGRADE_TIMESTAMP in the past, inject " +
      "OperatorFeeChangeRequest with approvalBeginTime > UPGRADE_TIMESTAMP, warp into " +
      "the execute window. Random/sticky grammar never constructs that storage shape.",
    forced_suite: "test/pentest/campaigns/06-ki-regression.campaign.test.ts",
    reopen_if:
      "SEC-SSV-01 residual closes (execute re-applies increase limit / generation stamp), " +
      "upgrade initializer clears pending requests on all live nets, or mainnet " +
      "operatorFeeChangeRequests enumeration is empty and the KI is archived.",
  },
  {
    id: "H4_CROSS_CLUSTER_ETH_VUNITS_LEAK",
    description:
      "Cross-cluster shared operator ethVUnits leakage under concurrent owners at scale",
    why_invisible:
      "Default world is one owner × one operator set. Shared-operator multi-cluster " +
      "physics (two owners, concurrent EB/remove/migrate on the same operatorIds) is " +
      "only lightly sampled in contaminated fixtures — not at scale concurrent " +
      "ownership churn that could leak ethVUnits across clusters.",
    forced_suite: "test/pentest/campaigns/07-contaminated.campaign.test.ts",
    reopen_if:
      "Contaminated shared_operator_multi world is removed, multi-owner concurrent " +
      "EB/remove/migrate scale tests are dropped, or operator ethVUnits accounting " +
      "is rewritten without dual-owner regression coverage.",
  },
  {
    id: "H5_CSSV_TRANSFER_HOOK_REENTRANCY",
    description:
      "cSSV transfer-hook reentrancy mid-reward with real CSSVToken production path",
    why_invisible:
      "Staking pen-test fixtures often use MockCSSV or settle rewards without a " +
      "hostile ERC-20 receiver. Production CSSVToken onCSSVTransfer hooks settle " +
      "accEthPerShare mid-transfer; generic grammar does not compose claimEthRewards " +
      "× transfer × reenter production path.",
    forced_suite: "test/integration/SSVNetwork/staking.test.ts",
    reopen_if:
      "CSSVToken / onCSSVTransfer semantics change, staking module drops transfer " +
      "settlement, or a production-path reentrancy suite is retired from integration.",
  },
];

/** Cap documented for CI / reviewers (do not expand without retiring a hole). */
export const MAX_STRUCTURAL_HOLES = 5;

export function holeIds(): string[] {
  return HOLES.map((h) => h.id);
}

export function getHole(id: string): StructuralHole | undefined {
  return HOLES.find((h) => h.id === id);
}
