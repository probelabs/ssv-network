/**
 * SSV Specter — Denomination Asymmetry Matrix
 *
 * The protocol maintains parallel SSV and ETH code paths (dual snapshots,
 * dual fee indices, dual liquidation). History shows bugs where a fix lands
 * on one denomination and not the other (sticky EB is the poster child).
 *
 * This matrix enumerates *operation pairs* that should be semantically
 * analogous and records whether:
 *   - both exist
 *   - both enforce the same precondition class
 *   - residual known issues are asymmetric
 *
 * Use as a manual + automated checklist generator — not a Solidity analyzer.
 */

export type Denom = "SSV" | "ETH" | "BOTH" | "ETH_ONLY" | "SSV_ONLY";

export interface AsymmetryRow {
  operation: string;
  ssvSurface: string;
  ethSurface: string;
  denom: Denom;
  /** Same precondition family? */
  preconditionsAligned: boolean | "unknown";
  /** Sticky / residual notes */
  residualRisk: string;
  knownIssue?: string;
  /** Suggested differential test */
  diffTest: string;
}

export const ASYMMETRY_MATRIX: AsymmetryRow[] = [
  {
    operation: "cluster fee settle on withdraw",
    ssvSurface: "ClusterLib.updateBalanceSSV",
    ethSurface: "ClusterLib.updateBalanceWithEB",
    denom: "BOTH",
    preconditionsAligned: true,
    residualRisk: "ETH uses vUnits; SSV uses validatorCount — intentional asymmetry",
    diffTest: "same blockDelta, compare burn ratio vs vUnits/validatorCount",
  },
  {
    operation: "empty validator remove EB residual",
    ssvSurface: "ValidatorLib remove (SSV)",
    ethSurface: "ValidatorLib remove (ETH)",
    denom: "BOTH",
    preconditionsAligned: false,
    residualRisk: "ETH zeros/resets EB; SSV leaves sticky vUnits",
    knownIssue: "SEC-SSV-03 / SEC-SSV-05",
    diffTest: "empty-remove then read clusterEB.vUnits on both denoms",
  },
  {
    operation: "liquidate",
    ssvSurface: "liquidateSSV",
    ethSurface: "liquidate",
    denom: "BOTH",
    preconditionsAligned: "unknown",
    residualRisk: "ETH liquidate may ignore latest EB root (SEC-SSV-04)",
    knownIssue: "SEC-SSV-04",
    diffTest: "stale high EB then underfund; compare liquidatability",
  },
  {
    operation: "operator fee declare/execute",
    ssvSurface: "legacy SSV fee fields",
    ethSurface: "ethFee + UPGRADE_TIMESTAMP guard",
    denom: "BOTH",
    preconditionsAligned: false,
    residualRisk: "Pre-upgrade request execute as ETH scale (SEC-SSV-01)",
    knownIssue: "SEC-SSV-01",
    diffTest: "inject fee request spanning upgrade; execute both denoms",
  },
  {
    operation: "operator earnings withdraw",
    ssvSurface: "withdrawOperatorEarningsSSV",
    ethSurface: "withdrawOperatorEarnings",
    denom: "BOTH",
    preconditionsAligned: true,
    residualRisk: "VERSION guard: wrong denom reverts InsufficientBalance",
    diffTest: "ETH-only operator calls SSV withdraw and vice versa",
  },
  {
    operation: "network fee update",
    ssvSurface: "updateNetworkFeeSSV",
    ethSurface: "updateNetworkFee",
    denom: "BOTH",
    preconditionsAligned: true,
    residualRisk: "Independent indices; ensure no cross-write",
    diffTest: "update ETH fee; assert SSV index unchanged",
  },
  {
    operation: "deposit",
    ssvSurface: "legacy SSV deposit (migration era)",
    ethSurface: "deposit payable",
    denom: "BOTH",
    preconditionsAligned: true,
    residualRisk: "Both allow deposit when inactive (reactivation funding)",
    diffTest: "deposit while liquidated; both credit balance",
  },
  {
    operation: "migrateClusterToETH",
    ssvSurface: "source SSV cluster",
    ethSurface: "dest ETH cluster",
    denom: "SSV_ONLY", // one-way
    preconditionsAligned: "unknown",
    residualRisk: "Phantom vUnits on empty sticky (SEC-SSV-05)",
    knownIssue: "SEC-SSV-05",
    diffTest: "shadow-ledger conservation of SSV refund + ETH open balance",
  },
  {
    operation: "updateClusterBalance (EB)",
    ssvSurface: "stores snapshot only (no fee vUnits)",
    ethSurface: "fee vUnits + optional auto-liq",
    denom: "BOTH",
    preconditionsAligned: false,
    residualRisk: "SSV ignores EB for fees until migrate",
    diffTest: "same EB proof on SSV vs ETH cluster; compare balance burn",
  },
  {
    operation: "staking fee sync",
    ssvSurface: "n/a",
    ethSurface: "accEthPerShare from network ETH fees",
    denom: "ETH_ONLY",
    preconditionsAligned: true,
    residualRisk: "totalSupply==0 skips accrual (SEC-SSV-02)",
    knownIssue: "SEC-SSV-02",
    diffTest: "syncFees with 0 cSSV then stake; orphan watermark check",
  },
];

export function asymmetryReport(): string {
  const lines = [
    "# SSV Denomination Asymmetry Matrix",
    "",
    "| Operation | Aligned | KI | Residual |",
    "|-----------|---------|----|----------|",
  ];
  for (const r of ASYMMETRY_MATRIX) {
    lines.push(
      `| ${r.operation} | ${r.preconditionsAligned} | ${r.knownIssue ?? "—"} | ${r.residualRisk.slice(0, 60)}… |`
    );
  }
  lines.push("", "## Differential tests to implement/run");
  for (const r of ASYMMETRY_MATRIX) {
    lines.push(`- **${r.operation}**: ${r.diffTest}`);
  }
  return lines.join("\n");
}

export function unalignedRows(): AsymmetryRow[] {
  return ASYMMETRY_MATRIX.filter((r) => r.preconditionsAligned === false);
}
