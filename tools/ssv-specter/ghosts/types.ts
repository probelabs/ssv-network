/**
 * SSV Specter — ghost snapshot types.
 *
 * A snapshot is a best-effort view of protocol books after a domain step.
 * Missing fields skip the corresponding G* check (partial observation is OK).
 */

/** Single cluster shadow view used by G3/G5/G7/G10. */
export interface SsvClusterSnap {
  /** Cluster identity key (owner+ops hash hex, or harness label). */
  hash?: string;
  validatorCount: bigint;
  /**
   * Explicit vUnits from EB storage (0 = implicit = validatorCount * 10_000).
   * Sticky residual: validatorCount==0 && explicitVUnits>0 → G10 soft.
   */
  explicitVUnits: bigint;
  /** Cluster balance in wei (ETH-denom) or packed-unpacked wei. */
  balance: bigint;
  active?: boolean;
  /** Dual-book denomination when known. */
  version?: "ssv" | "eth" | "unknown";
  /**
   * When true, this amount was produced by a packing-sensitive fee path
   * and must be divisible by ETH_DEDUCTED (G0).
   */
  balanceIsPackedFee?: boolean;
}

/** Tracked ETH amount that participates in fee packing checks (G0). */
export interface PackedEthAmount {
  label?: string;
  amount: bigint;
  /** When true, amount must be % ETH_DEDUCTED == 0. */
  isPacked: boolean;
}

/** Optional dual-book conflict observation (G5). */
export interface DualDenomConflict {
  hash: string;
  ssvActive: boolean;
  ethActive: boolean;
  /**
   * When true we have hard proof both books are live for the same hash.
   * When false/undefined, treat as soft telemetry only.
   */
  proven?: boolean;
}

/** Phantom-migrate observation (G11 soft). */
export interface PhantomMigrateObs {
  afterEmptyMigrate: boolean;
  operatorVUnitsDelta: bigint;
  hadValidators: boolean;
}

/**
 * Point-in-time protocol books for ghost observe/checkHard/checkSoft.
 * All fields optional so partial harness snapshots remain valid.
 */
export interface SsvSnapshot {
  /** Native ETH held by SSVNetwork (or proxy target). */
  contractBalance?: bigint;
  /** Cluster ETH balances (liability side). */
  clusterBalances?: readonly bigint[];
  /** Operator accrued ETH earnings. */
  operatorEarnings?: readonly bigint[];
  /** DAO / network ETH earnings. */
  networkEarnings?: bigint;
  /** Pending staking rewards (unclaimed ETH to stakers). */
  pendingStakingRewards?: bigint;

  /** cSSV total supply (G2). */
  cssvSupply?: bigint;
  /** Staked SSV principal still backing cSSV 1:1 (G2). */
  stakedPrincipal?: bigint;
  /** Alias for totalCssv used by G6/G12 (falls back to cssvSupply). */
  totalCssv?: bigint;

  /** Per-cluster detailed snaps (G3/G5/G7/G10). */
  clusters?: readonly SsvClusterSnap[];

  /** Operator set sizes for tracked registrations (G4). */
  trackedOperatorSetSizes?: readonly number[];

  /** Dual-denom observations (G5). */
  dualDenomConflicts?: readonly DualDenomConflict[];

  /**
   * Staking accumulator (G6). Checked monotonic when totalCssv > 0 and feesSynced.
   */
  accEthPerShare?: bigint;
  /** Whether fee accrual was synced this step (enables G6). */
  feesSynced?: boolean;

  /** Fee amounts subject to ETH packing (G0). */
  packedEthFees?: readonly PackedEthAmount[];

  /** Soft: empty-cSSV supply while network fees accrued (G12 / SEC-SSV-02). */
  networkFeesAccruedWhileEmptyCssv?: boolean;

  /** Soft: phantom migrate (G11). */
  phantomMigrate?: PhantomMigrateObs;

  /**
   * Optional fee-settle shadow vs chain for sampleMarkDrift.
   * Integrate with shadow-ledger formulas outside the ghost.
   */
  feeShadow?: {
    shadowBalance?: bigint;
    chainBalance?: bigint;
    shadowUsage?: bigint;
    chainUsage?: bigint;
  };

  /** Free-form tag for failure messages. */
  tag?: string;
}

export interface HardCheckResult {
  ok: boolean;
  failures: string[];
}

export interface SoftCheckResult {
  hits: string[];
}

export interface GhostTelemetry {
  hardChecks: number;
  softHits: number;
  peakStickyVUnits: bigint;
  g0Failures: number;
  g1Failures: number;
  g2Failures: number;
  g3Failures: number;
  g4Failures: number;
  g5Failures: number;
  g6Failures: number;
  g7Failures: number;
  g10Hits: number;
  g11Hits: number;
  g12Hits: number;
  g13Hits: number;
  markDriftSamples: number;
  lastMarkDriftBps: number;
  peakMarkDriftBps: number;
  lastMarkDriftAbs: bigint;
}
