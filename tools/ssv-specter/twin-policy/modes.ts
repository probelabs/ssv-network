/**
 * SSV Specter — Honest / Lazy twin policy (offline)
 *
 * Port of Tare domain-fuzzer HonestIM vs LazyIM differential:
 * same scenario under both PolicyMode values; hard conservation both;
 * soft divergence documents ops lag (SEC-SSV-04 stale-EB liquidate), not novel High.
 *
 * Modes
 *   HonestOracle     — always commit latest EB when available before liquidate/update
 *   LazyOracle       — skip root updates inside a freshness window
 *   HonestLiquidator — liquidate ASAP when liquidatable under current view
 *   LazyLiquidator   — delay N blocks after first liquidatable observation
 */

import {
  effectiveVUnits,
  ebToVUnits,
  isLiquidatable,
  shadowEthFeeBurn,
  shadowLiquidationThreshold,
  type EthClusterSnapshot,
} from "../shadow-ledger/formulas.ts";

// ---------------------------------------------------------------------------
// Policy types
// ---------------------------------------------------------------------------

export type PolicyMode = "honest" | "lazy";

export type FeeSensitiveOp = "liquidate" | "update" | "withdraw" | "migrate";

export interface TwinPolicyConfig {
  mode: PolicyMode;
  /** Blocks during which LazyOracle may skip root commits after last root. */
  freshnessWindowBlocks: number;
  /** Blocks LazyLiquidator waits after first liquidatable signal. */
  liquidatorDelayBlocks: number;
  minBlocksBeforeLiq: bigint;
  burnRatePerVUnit: bigint;
  minCollateral: bigint;
}

export const DEFAULT_TWIN_CONFIG: Omit<TwinPolicyConfig, "mode"> = {
  freshnessWindowBlocks: 32,
  liquidatorDelayBlocks: 16,
  minBlocksBeforeLiq: 50_190n,
  burnRatePerVUnit: 1_775_400_000n / 10_000n, // abstract per-vUnit burn proxy
  minCollateral: 940_000_000_000_000n, // 0.00094 ETH
};

// ---------------------------------------------------------------------------
// Oracle policies
// ---------------------------------------------------------------------------

export interface OracleDecision {
  commitRoot: boolean;
  reason: string;
}

/** HonestOracle: always commit latest EB when available before fee-sensitive ops. */
export class HonestOracle {
  readonly mode: PolicyMode = "honest";

  shouldCommitRootBefore(
    _op: FeeSensitiveOp,
    latestRootAvailable: boolean,
    _blocksSinceLastRoot: number,
  ): OracleDecision {
    if (!latestRootAvailable) {
      return { commitRoot: false, reason: "no_pending_root" };
    }
    return { commitRoot: true, reason: "honest_always_refresh" };
  }
}

/**
 * LazyOracle: skip root updates inside the freshness window (models SEC-SSV-04).
 * Outside the window, still commits (ops eventually catch up).
 */
export class LazyOracle {
  readonly mode: PolicyMode = "lazy";
  constructor(public readonly freshnessWindowBlocks: number) {}

  shouldCommitRootBefore(
    _op: FeeSensitiveOp,
    latestRootAvailable: boolean,
    blocksSinceLastRoot: number,
  ): OracleDecision {
    if (!latestRootAvailable) {
      return { commitRoot: false, reason: "no_pending_root" };
    }
    if (blocksSinceLastRoot <= this.freshnessWindowBlocks) {
      return {
        commitRoot: false,
        reason: `lazy_skip_inside_window age=${blocksSinceLastRoot} window=${this.freshnessWindowBlocks}`,
      };
    }
    return { commitRoot: true, reason: "lazy_catchup_outside_window" };
  }
}

export type OraclePolicy = HonestOracle | LazyOracle;

// ---------------------------------------------------------------------------
// Liquidator policies
// ---------------------------------------------------------------------------

export interface LiquidatorDecision {
  liquidate: boolean;
  reason: string;
}

/** HonestLiquidator: liquidate ASAP when liquidatable under current view. */
export class HonestLiquidator {
  readonly mode: PolicyMode = "honest";

  shouldLiquidate(
    liquidatableNow: boolean,
    _blocksSinceFirstLiquidatable: number,
  ): LiquidatorDecision {
    if (!liquidatableNow) {
      return { liquidate: false, reason: "not_liquidatable" };
    }
    return { liquidate: true, reason: "honest_asap" };
  }
}

/** LazyLiquidator: delay N blocks after first liquidatable observation. */
export class LazyLiquidator {
  readonly mode: PolicyMode = "lazy";
  constructor(public readonly delayBlocks: number) {}

  shouldLiquidate(
    liquidatableNow: boolean,
    blocksSinceFirstLiquidatable: number,
  ): LiquidatorDecision {
    if (!liquidatableNow) {
      return { liquidate: false, reason: "not_liquidatable" };
    }
    if (blocksSinceFirstLiquidatable < this.delayBlocks) {
      return {
        liquidate: false,
        reason: `lazy_delay age=${blocksSinceFirstLiquidatable} delay=${this.delayBlocks}`,
      };
    }
    return { liquidate: true, reason: "lazy_after_delay" };
  }
}

export type LiquidatorPolicy = HonestLiquidator | LazyLiquidator;

export function oracleFor(mode: PolicyMode, cfg: TwinPolicyConfig): OraclePolicy {
  return mode === "honest"
    ? new HonestOracle()
    : new LazyOracle(cfg.freshnessWindowBlocks);
}

export function liquidatorFor(mode: PolicyMode, cfg: TwinPolicyConfig): LiquidatorPolicy {
  return mode === "honest"
    ? new HonestLiquidator()
    : new LazyLiquidator(cfg.liquidatorDelayBlocks);
}

// ---------------------------------------------------------------------------
// Twin world scenario (offline stale-EB liquidate)
// ---------------------------------------------------------------------------

export interface TwinScenario {
  id: string;
  /** Stored / stale explicit vUnits (0 = implicit). */
  staleExplicitVUnits: bigint;
  /** Latest committed root EB in whole ETH (truth). */
  latestEbWholeEth: bigint;
  validatorCount: bigint;
  balance: bigint;
  /** Blocks since last root was applied on-chain. */
  blocksSinceLastRoot: number;
  /** Whether a newer root than stored EB is available to commit. */
  latestRootAvailable: boolean;
  /** Operator + network index advance to settle before liq check. */
  opIndexDelta: bigint;
  netIndexDelta: bigint;
  /** Simulation horizon (blocks) for liquidator delay clock. */
  horizonBlocks?: number;
}

export interface TwinWorldSnapshot {
  mode: PolicyMode;
  cluster: EthClusterSnapshot;
  appliedLatestRoot: boolean;
  oracleDecision: OracleDecision;
  liquidatable: boolean;
  liquidatorDecision: LiquidatorDecision;
  liquidated: boolean;
  usage: bigint;
  vUnitsUsed: bigint;
  alerts: string[];
  /** Soft residual tags (do not fail hard conservation). */
  softResiduals: string[];
}

export interface TwinPolicyDiffResult {
  scenarioId: string;
  honest: TwinWorldSnapshot;
  lazy: TwinWorldSnapshot;
  /** Alerts that differ between modes (ordering / lag / soft). */
  divergenceAlerts: string[];
  /** True if both modes conserve (no negative balance artifact / hard break). */
  hardConservationOk: boolean;
  /**
   * soft | hard classification for residual parking:
   *  - soft: only Lazy path diverges (OOS_TRUST / SEC-SSV-04 class)
   *  - hard: honest path also broken or conservation fails
   *  - none: no material divergence
   */
  residualClass: "none" | "soft" | "hard";
  refuseHint: "none" | "OOS_TRUST" | "KNOWN_ISSUE" | "EXHAUSTED_NULL";
}

function liquidatableFor(
  cluster: EthClusterSnapshot,
  cfg: TwinPolicyConfig,
): { liquidatable: boolean; vUnits: bigint; threshold: bigint } {
  const vUnits = effectiveVUnits(cluster.explicitVUnits, cluster.validatorCount);
  const threshold = shadowLiquidationThreshold(
    cfg.minBlocksBeforeLiq,
    cfg.burnRatePerVUnit,
    vUnits,
  );
  return {
    liquidatable: isLiquidatable(cluster.balance, cfg.minCollateral, threshold),
    vUnits,
    threshold,
  };
}

/**
 * Run one mode of the stale-EB liquidate scenario offline.
 *
 * Sequence (mirrors SEC-SSV-04):
 * 1. Cluster has stale explicit/implicit EB on-chain.
 * 2. Fee-sensitive op = liquidate is requested.
 * 3. Oracle policy decides whether to apply latest root first.
 * 4. Accrue fees under the chosen vUnits view.
 * 5. Liquidator policy decides whether/when to liquidate.
 */
export function runTwinWorld(
  scenario: TwinScenario,
  mode: PolicyMode,
  cfgPartial?: Partial<TwinPolicyConfig>,
): TwinWorldSnapshot {
  const cfg: TwinPolicyConfig = {
    ...DEFAULT_TWIN_CONFIG,
    ...cfgPartial,
    mode,
  };
  const alerts: string[] = [];
  const softResiduals: string[] = [];
  const oracle = oracleFor(mode, cfg);
  const liquidator = liquidatorFor(mode, cfg);

  let cluster: EthClusterSnapshot = {
    balance: scenario.balance,
    index: 0n,
    networkFeeIndex: 0n,
    validatorCount: scenario.validatorCount,
    explicitVUnits: scenario.staleExplicitVUnits,
    active: true,
  };

  const oracleDecision = oracle.shouldCommitRootBefore(
    "liquidate",
    scenario.latestRootAvailable,
    scenario.blocksSinceLastRoot,
  );

  let appliedLatestRoot = false;
  if (oracleDecision.commitRoot && scenario.latestRootAvailable) {
    cluster = {
      ...cluster,
      explicitVUnits: ebToVUnits(scenario.latestEbWholeEth),
    };
    appliedLatestRoot = true;
    alerts.push(`ROOT_APPLIED mode=${mode} eb=${scenario.latestEbWholeEth}`);
  } else if (scenario.latestRootAvailable && !oracleDecision.commitRoot) {
    softResiduals.push(`STALE_EB_VIEW mode=${mode} ${oracleDecision.reason}`);
    alerts.push(`ROOT_SKIPPED mode=${mode} ${oracleDecision.reason}`);
  }

  // Settle fees under the (possibly stale) view
  const burn = shadowEthFeeBurn(
    cluster,
    scenario.opIndexDelta,
    scenario.netIndexDelta,
  );
  cluster = {
    ...cluster,
    balance: burn.newBalance,
    index: scenario.opIndexDelta,
    networkFeeIndex: scenario.netIndexDelta,
  };

  const { liquidatable, vUnits } = liquidatableFor(cluster, cfg);
  if (liquidatable) {
    alerts.push(`LIQUIDATABLE mode=${mode} vUnits=${vUnits} bal=${cluster.balance}`);
  } else {
    alerts.push(`NOT_LIQUIDATABLE mode=${mode} vUnits=${vUnits} bal=${cluster.balance}`);
  }

  // Liquidator delay clock: honest always 0 if liquidatable; lazy waits
  const horizon = scenario.horizonBlocks ?? cfg.liquidatorDelayBlocks + 1;
  let liquidated = false;
  let liquidatorDecision: LiquidatorDecision = {
    liquidate: false,
    reason: "not_checked",
  };

  if (liquidatable) {
    // Simulate progressive blocks since first liquidatable signal
    for (let age = 0; age <= horizon; age++) {
      liquidatorDecision = liquidator.shouldLiquidate(true, age);
      if (liquidatorDecision.liquidate) {
        liquidated = true;
        cluster = { ...cluster, active: false, balance: 0n };
        alerts.push(`LIQUIDATED mode=${mode} age=${age} ${liquidatorDecision.reason}`);
        break;
      }
    }
    if (!liquidated) {
      softResiduals.push(`LIQ_DELAYED mode=${mode} ${liquidatorDecision.reason}`);
      alerts.push(`LIQ_NOT_EXECUTED mode=${mode} ${liquidatorDecision.reason}`);
    }
  } else {
    liquidatorDecision = liquidator.shouldLiquidate(false, 0);
    // SEC-SSV-04 shape: truth might be liquidatable under latest EB but view is stale
    if (scenario.latestRootAvailable && !appliedLatestRoot) {
      const truthCluster: EthClusterSnapshot = {
        ...cluster,
        explicitVUnits: ebToVUnits(scenario.latestEbWholeEth),
      };
      const truth = liquidatableFor(truthCluster, cfg);
      if (truth.liquidatable) {
        softResiduals.push("SEC-SSV-04_STALE_LIQ_GAP");
        alerts.push(
          `STALE_LIQ_GAP mode=${mode} truth_vUnits=${truth.vUnits} view_vUnits=${vUnits}`,
        );
      }
    }
  }

  return {
    mode,
    cluster,
    appliedLatestRoot,
    oracleDecision,
    liquidatable,
    liquidatorDecision,
    liquidated,
    usage: burn.usage,
    vUnitsUsed: burn.vUnits,
    alerts,
    softResiduals,
  };
}

/**
 * Run the same scenario under honest and lazy modes; report divergence.
 * Hard conservation: balances never under-flow beyond the max(0,.) model;
 * soft residual if only lazy diverges on liquidate/root application.
 */
export function runTwinPolicyDiff(
  scenario: TwinScenario,
  cfgPartial?: Partial<TwinPolicyConfig>,
): TwinPolicyDiffResult {
  const honest = runTwinWorld(scenario, "honest", cfgPartial);
  const lazy = runTwinWorld(scenario, "lazy", cfgPartial);

  const divergenceAlerts: string[] = [];

  if (honest.appliedLatestRoot !== lazy.appliedLatestRoot) {
    divergenceAlerts.push(
      `ROOT_APPLY_DIVERGE honest=${honest.appliedLatestRoot} lazy=${lazy.appliedLatestRoot}`,
    );
  }
  if (honest.liquidated !== lazy.liquidated) {
    divergenceAlerts.push(
      `LIQUIDATE_DIVERGE honest=${honest.liquidated} lazy=${lazy.liquidated}`,
    );
  }
  if (honest.liquidatable !== lazy.liquidatable) {
    divergenceAlerts.push(
      `LIQUIDATABLE_VIEW_DIVERGE honest=${honest.liquidatable} lazy=${lazy.liquidatable}`,
    );
  }
  if (honest.vUnitsUsed !== lazy.vUnitsUsed) {
    divergenceAlerts.push(
      `VUNITS_DIVERGE honest=${honest.vUnitsUsed} lazy=${lazy.vUnitsUsed}`,
    );
  }
  if (honest.usage !== lazy.usage) {
    divergenceAlerts.push(
      `FEE_USAGE_DIVERGE honest=${honest.usage} lazy=${lazy.usage}`,
    );
  }

  // Hard conservation: usage ≤ starting balance; no active cluster with negative bal
  const hardConservationOk =
    honest.usage <= scenario.balance &&
    lazy.usage <= scenario.balance &&
    honest.cluster.balance >= 0n &&
    lazy.cluster.balance >= 0n;

  let residualClass: TwinPolicyDiffResult["residualClass"] = "none";
  let refuseHint: TwinPolicyDiffResult["refuseHint"] = "none";

  if (!hardConservationOk) {
    residualClass = "hard";
    refuseHint = "none"; // hard break — do not park
  } else if (divergenceAlerts.length > 0) {
    // Soft if honest still liquidates when truth requires it / conserves;
    // lazy-only lag is OOS_TRUST / KNOWN_ISSUE (SEC-SSV-04)
    const onlyLazyWorse =
      honest.liquidated && !lazy.liquidated && honest.appliedLatestRoot && !lazy.appliedLatestRoot;
    const softGap =
      lazy.softResiduals.includes("SEC-SSV-04_STALE_LIQ_GAP") ||
      onlyLazyWorse ||
      (honest.appliedLatestRoot && !lazy.appliedLatestRoot);

    if (softGap && honest.cluster.balance >= 0n) {
      residualClass = "soft";
      refuseHint = "OOS_TRUST"; // Lazy ops — or KNOWN_ISSUE via SEC-SSV-04
      divergenceAlerts.push(
        "SOFT_RESIDUAL: park as OOS_TRUST / KNOWN_ISSUE (SEC-SSV-04); not novel High",
      );
    } else if (!honest.liquidated && lazy.liquidated) {
      // Unexpected ordering — still soft unless conservation breaks
      residualClass = "soft";
      refuseHint = "OOS_TRUST";
      divergenceAlerts.push("SOFT_RESIDUAL: unexpected Lazy-faster ordering");
    } else {
      residualClass = "soft";
      refuseHint = "KNOWN_ISSUE";
    }
  }

  return {
    scenarioId: scenario.id,
    honest,
    lazy,
    divergenceAlerts,
    hardConservationOk,
    residualClass,
    refuseHint,
  };
}

/** Canonical offline scenario: stale low EB, latest high EB, thin collateral. */
export function staleEbLiquidateScenario(): TwinScenario {
  // 1 validator, stale implicit 32 ETH (vUnits=10000); latest root says 2048 ETH
  // Thin balance so high-EB threshold makes it liquidatable after root apply.
  return {
    id: "stale-eb-liquidate-sec-ssv-04",
    staleExplicitVUnits: 0n, // implicit baseline
    latestEbWholeEth: 2048n,
    validatorCount: 1n,
    // Balance above min collateral for implicit view after modest burn,
    // but under high-EB liquidation threshold.
    balance: 10n ** 15n, // 0.001 ETH — thin
    blocksSinceLastRoot: 8, // inside default freshness window (32)
    latestRootAvailable: true,
    opIndexDelta: 100n,
    netIndexDelta: 50n,
    horizonBlocks: 64,
  };
}

/** Control: no pending root — modes should not diverge on root apply. */
export function noPendingRootScenario(): TwinScenario {
  return {
    ...staleEbLiquidateScenario(),
    id: "no-pending-root-control",
    latestRootAvailable: false,
  };
}

/** Control: Lazy outside freshness window still commits (catch-up). */
export function outsideWindowScenario(): TwinScenario {
  return {
    ...staleEbLiquidateScenario(),
    id: "outside-freshness-window",
    blocksSinceLastRoot: 10_000,
  };
}
