/**
 * SSV Specter — Shadow Ledger formulas
 *
 * Pure TypeScript reimplementation of SPEC.md / ClusterLib accounting.
 * Diff these against on-chain results after every mutation: when the contract
 * and the shadow disagree, you found an accounting bug (or a SPEC drift).
 *
 * This is NOT a generic fuzzer oracle — it encodes SSV-specific rules:
 *   - vUnits = ceil(EB_eth * 10000 / 32)
 *   - implicit EB: vUnits = validatorCount * 10000
 *   - dual packing scales (1e7 SSV, 1e5 ETH)
 *   - fee burn = (opIndexDelta + netIndexDelta) * vUnits / BPS * ETH_DEDUCTED
 */

export const BPS = 10_000n;
export const DEFAULT_EB_ETH = 32n;
export const MAX_EB_ETH = 2048n;
export const ETH_DEDUCTED = 100_000n;
export const SSV_DEDUCTED = 10_000_000n;
export const PRECISION_1E18 = 10n ** 18n;

/** Ceiling division: ceil(a/b) for positive integers. */
export function ceilDiv(a: bigint, b: bigint): bigint {
  if (b === 0n) throw new Error("ceilDiv by zero");
  if (a === 0n) return 0n;
  return (a - 1n) / b + 1n;
}

/**
 * ClusterLib.ebToVUnits: effectiveBalance is whole ETH (uint32).
 * vUnits = ceil(EB * BPS / 32)
 */
export function ebToVUnits(effectiveBalanceWholeEth: bigint): bigint {
  if (effectiveBalanceWholeEth === 0n) return 0n;
  const vUnits = effectiveBalanceWholeEth * BPS;
  const perValidator = DEFAULT_EB_ETH; // DEFAULT_EB / 1 ether == 32
  return ceilDiv(vUnits, perValidator);
}

/** Floor reverse map (lossy). */
export function vUnitsToEB(vUnits: bigint): bigint {
  return (vUnits * DEFAULT_EB_ETH) / BPS;
}

/**
 * getVUnits rule: if stored explicit vUnits == 0 → implicit = validatorCount * BPS
 */
export function effectiveVUnits(explicitVUnits: bigint, validatorCount: bigint): bigint {
  if (explicitVUnits === 0n) return validatorCount * BPS;
  return explicitVUnits;
}

export interface EthClusterSnapshot {
  balance: bigint;
  index: bigint; // operator fee index snapshot
  networkFeeIndex: bigint;
  validatorCount: bigint;
  explicitVUnits: bigint; // 0 = implicit
  active: boolean;
}

/**
 * ETH cluster fee burn for an index advance (ClusterLib.updateBalanceWithEB).
 * usage = ((idxOp * units)/BPS + (idxNet * units)/BPS) * ETH_DEDUCTED
 * balance = max(0, balance - usage)
 */
export function shadowEthFeeBurn(
  cluster: EthClusterSnapshot,
  newOperatorIndex: bigint,
  newNetworkFeeIndex: bigint
): { usage: bigint; newBalance: bigint; vUnits: bigint } {
  const vUnits = effectiveVUnits(cluster.explicitVUnits, cluster.validatorCount);
  const units = vUnits;
  const idxNet = newNetworkFeeIndex - cluster.networkFeeIndex;
  const idxOp = newOperatorIndex - cluster.index;
  const networkFeeUnits = (idxNet * units) / BPS;
  const usageUnits = (idxOp * units) / BPS + networkFeeUnits;
  const usage = usageUnits * ETH_DEDUCTED;
  const newBalance = usage > cluster.balance ? 0n : cluster.balance - usage;
  return { usage, newBalance, vUnits };
}

/**
 * Legacy SSV cluster fee (validatorCount * index deltas, no vUnits).
 * fees = (operatorIndexDelta + networkFeeIndexDelta) * validatorCount
 * then unpack by DEDUCTED_DIGITS when comparing balances.
 */
export function shadowSsvFeeBurn(
  validatorCount: bigint,
  opIndexDelta: bigint,
  netIndexDelta: bigint
): bigint {
  return (opIndexDelta + netIndexDelta) * validatorCount;
}

/** Packing gate: amount must be divisible by scale or MaxPrecisionExceeded. */
export function packingOk(amount: bigint, scale: bigint): boolean {
  return amount % scale === 0n;
}

/** Liquidation threshold (ETH): minBlocks * burnRate * vUnits / BPS * ETH_DEDUCTED */
export function shadowLiquidationThreshold(
  minBlocksBeforeLiq: bigint,
  burnRatePerVUnit: bigint,
  vUnits: bigint
): bigint {
  const thresholdUnits = (minBlocksBeforeLiq * burnRatePerVUnit * vUnits) / BPS;
  return thresholdUnits * ETH_DEDUCTED;
}

export function isLiquidatable(
  balance: bigint,
  minCollateral: bigint,
  liqThreshold: bigint
): boolean {
  return balance < minCollateral || balance < liqThreshold;
}

/** Staking accumulator: accEthPerShare += newFeesWei * 1e18 / totalCSSV */
export function shadowAccrueRewards(
  accEthPerShare: bigint,
  newFeesWei: bigint,
  totalCssv: bigint
): bigint {
  if (totalCssv === 0n) return accEthPerShare; // SEC-SSV-02 orphan path: no update
  return accEthPerShare + (newFeesWei * PRECISION_1E18) / totalCssv;
}

export function shadowPendingReward(
  cssvBalance: bigint,
  accEthPerShare: bigint,
  userIndex: bigint
): bigint {
  return (cssvBalance * (accEthPerShare - userIndex)) / PRECISION_1E18;
}

export interface DiffFinding {
  field: string;
  shadow: string;
  chain: string;
  delta?: string;
}

export function diffBigint(
  field: string,
  shadow: bigint,
  chain: bigint
): DiffFinding | null {
  if (shadow === chain) return null;
  return {
    field,
    shadow: shadow.toString(),
    chain: chain.toString(),
    delta: (chain - shadow).toString(),
  };
}

/**
 * Hard assert for shadow↔chain (or shadow↔expected) agreement.
 * Throws on mismatch beyond optional absolute tolerance.
 * Used by canary red-team and live campaign fee steps.
 */
export function assertShadowDiff(
  field: string,
  shadow: bigint,
  chain: bigint,
  opts?: { tolerance?: bigint; context?: string },
): void {
  const tol = opts?.tolerance ?? 0n;
  const delta = shadow > chain ? shadow - chain : chain - shadow;
  if (delta > tol) {
    const ctx = opts?.context ? ` (${opts.context})` : "";
    throw new Error(
      `shadow-diff ${field}${ctx}: shadow=${shadow} chain=${chain} |delta|=${delta} tol=${tol}`,
    );
  }
}

/**
 * Deliberately wrong ETH fee burn (forgets ETH_DEDUCTED scale).
 * Canary tests require this to *disagree* with shadowEthFeeBurn — proves detector lives.
 */
export function wrongShadowEthFeeBurnForgetScale(
  cluster: EthClusterSnapshot,
  newOperatorIndex: bigint,
  newNetworkFeeIndex: bigint,
): { usage: bigint; newBalance: bigint; vUnits: bigint } {
  const correct = shadowEthFeeBurn(cluster, newOperatorIndex, newNetworkFeeIndex);
  // Bug class: treat usageUnits as wei (omit * ETH_DEDUCTED)
  const usage = correct.usage / ETH_DEDUCTED;
  const newBalance = usage > cluster.balance ? 0n : cluster.balance - usage;
  return { usage, newBalance, vUnits: correct.vUnits };
}
