/**
 * SSV Specter — Precision Lattice Walker
 *
 * SSV uses two packing scales:
 *   PackedSSV:  amount % 10_000_000 == 0
 *   PackedETH:  amount % 100_000    == 0
 *
 * Most fuzzers sample continuous ranges and rarely hit the *residue classes*
 * that gate MaxPrecisionExceeded vs silent truncation bugs.
 *
 * This walker enumerates a finite lattice of residues around every
 * value-taking entrypoint (deposit, withdraw, fee declare, stake, network fee).
 */

import { ETH_DEDUCTED, SSV_DEDUCTED, packingOk } from "../shadow-ledger/formulas.ts";

export type PackScale = "ETH" | "SSV";

export interface LatticePoint {
  scale: PackScale;
  modulus: bigint;
  residue: bigint;
  value: bigint;
  packingOk: boolean;
  label: string;
}

export interface EntrypointLattice {
  entrypoint: string;
  scale: PackScale;
  points: LatticePoint[];
}

function pointsAround(scale: PackScale, bases: bigint[]): LatticePoint[] {
  const mod = scale === "ETH" ? ETH_DEDUCTED : SSV_DEDUCTED;
  const residues = [
    0n,
    1n,
    mod - 1n,
    mod / 2n,
    // interesting cross-scale pollution: other scale's modulus
    scale === "ETH" ? SSV_DEDUCTED % mod : ETH_DEDUCTED % mod,
  ];
  const out: LatticePoint[] = [];
  for (const base of bases) {
    for (const r of residues) {
      // align base down to multiple of mod, then add residue
      const aligned = (base / mod) * mod;
      const value = aligned + r;
      out.push({
        scale,
        modulus: mod,
        residue: r,
        value,
        packingOk: packingOk(value, mod),
        label: `${scale}:base≈${base}:res=${r}`,
      });
    }
  }
  // pure residues at small magnitudes
  for (const r of residues) {
    out.push({
      scale,
      modulus: mod,
      residue: r,
      value: r,
      packingOk: packingOk(r, mod),
      label: `${scale}:pure:res=${r}`,
    });
  }
  return out;
}

/** Protocol value entrypoints and which packing scale they use. */
export function protocolLattices(): EntrypointLattice[] {
  const ethBases = [
    0n,
    10n ** 15n,
    10n ** 18n,
    32n * 10n ** 18n,
    1_778_800_000n, // DEFAULT_OPERATOR_ETH_FEE-ish
  ];
  const ssvBases = [0n, 10n ** 9n, 10n ** 18n, 10n ** 21n];

  return [
    { entrypoint: "clusters.deposit(ETH)", scale: "ETH", points: pointsAround("ETH", ethBases) },
    { entrypoint: "clusters.withdraw(ETH)", scale: "ETH", points: pointsAround("ETH", ethBases) },
    { entrypoint: "operators.declareOperatorFee", scale: "ETH", points: pointsAround("ETH", ethBases) },
    { entrypoint: "operators.reduceOperatorFee", scale: "ETH", points: pointsAround("ETH", ethBases) },
    { entrypoint: "dao.updateNetworkFee", scale: "ETH", points: pointsAround("ETH", ethBases) },
    { entrypoint: "dao.updateMinimumLiquidationCollateral", scale: "ETH", points: pointsAround("ETH", ethBases) },
    { entrypoint: "staking.stake(SSV)", scale: "SSV", points: pointsAround("SSV", ssvBases) },
    { entrypoint: "legacy.depositSSV", scale: "SSV", points: pointsAround("SSV", ssvBases) },
    { entrypoint: "operators.withdrawOperatorEarningsSSV", scale: "SSV", points: pointsAround("SSV", ssvBases) },
  ];
}

/**
 * Cross-scale poison cases: feed SSV-scale-aligned amounts into ETH entrypoints
 * (and vice versa). Catches "wrong scale accepted" classes (SEC-SSV-01 family).
 */
export function crossScalePoison(): { label: string; value: bigint; ethOk: boolean; ssvOk: boolean }[] {
  const candidates = [
    SSV_DEDUCTED, // 1e7 — ok SSV, may be ok ETH if multiple of 1e5
    ETH_DEDUCTED, // 1e5 — ok ETH, not ok SSV
    SSV_DEDUCTED + 1n,
    ETH_DEDUCTED * 3n + 1n,
    1_778_800_000n, // divisible by 1e5?
    10_000_000_000n,
  ];
  return candidates.map((value) => ({
    label: `poison:${value}`,
    value,
    ethOk: packingOk(value, ETH_DEDUCTED),
    ssvOk: packingOk(value, SSV_DEDUCTED),
  }));
}

export function latticeStats(): {
  entrypoints: number;
  totalPoints: number;
  rejectExpected: number;
  acceptExpected: number;
} {
  const lattices = protocolLattices();
  let total = 0;
  let reject = 0;
  for (const L of lattices) {
    total += L.points.length;
    reject += L.points.filter((p) => !p.packingOk).length;
  }
  return {
    entrypoints: lattices.length,
    totalPoints: total,
    rejectExpected: reject,
    acceptExpected: total - reject,
  };
}
