/**
 * SSV Specter — SsvGhostState
 *
 * Port of Tare's TareGhostState pattern: shadow books + hard conservation after
 * every domain step, soft telemetry that never alone fails a campaign.
 *
 * ## Hard invariants (assert-fail campaigns when checkHard fails)
 *  G0  packing: tracked ETH fee amounts labeled packed must be % ETH_DEDUCTED == 0
 *  G1  ETH conservation-ish: contractBalance >= Σ(cluster + op + network + pending stake)
 *      — HARD underfund only (balance < liabilities)
 *  G2  cSSV 1:1: cssvSupply == stakedPrincipal when both known
 *  G3  vUnits bounds: if explicitVUnits > 0 && validatorCount > 0,
 *      explicitVUnits >= validatorCount * 10_000 (min 32 ETH/val floor)
 *  G4  operator set shape for tracked registrations: n in 4..13 and n % 3 == 1
 *  G5  dual-denom mutex: same cluster hash not active SSV and ETH simultaneously
 *      (hard when proven; soft observation if unproven)
 *  G6  accEthPerShare monotonic non-decreasing when totalCssv > 0 and feesSynced
 *  G7  cluster balance never underflows in shadow (balance >= 0 always)
 *
 * ## Soft (never fail alone; telemetry)
 *  G10 sticky empty: validatorCount==0 && explicitVUnits>0 (SEC-SSV-03/05 class)
 *  G11 phantom migrate: after migrate empty, operator vUnits delta without validators
 *  G12 empty cSSV supply fee orphan: totalCssv==0 but network fees accrued (SEC-SSV-02)
 *  G13 soft underburn: contractBalance >> liabilities (orphan watermark)
 */

import { ETH_DEDUCTED, packingOk } from "../shadow-ledger/formulas.ts";
import type {
  GhostTelemetry,
  HardCheckResult,
  SoftCheckResult,
  SsvSnapshot,
} from "./types.ts";

/** Implicit vUnits per validator at 32 ETH (BPS = 10_000). */
export const VUNITS_PER_VALIDATOR = 10_000n;

/** Operator set legal shape (protocol). */
export const MIN_OPS = 4;
export const MAX_OPS = 13;

/** Soft underburn threshold: surplus > max(1% of liabilities, 0.01 ETH) → G13. */
const UNDERBURN_BPS = 100n; // 1%
const UNDERBURN_FLOOR_WEI = 10n ** 16n; // 0.01 ETH

function sumBigints(values: readonly bigint[] | undefined): bigint {
  if (!values?.length) return 0n;
  return values.reduce((a, b) => a + b, 0n);
}

function liabilitiesOf(snap: SsvSnapshot): bigint {
  return (
    sumBigints(snap.clusterBalances) +
    sumBigints(snap.operatorEarnings) +
    (snap.networkEarnings ?? 0n) +
    (snap.pendingStakingRewards ?? 0n)
  );
}

function totalCssvOf(snap: SsvSnapshot): bigint | undefined {
  if (snap.totalCssv !== undefined) return snap.totalCssv;
  if (snap.cssvSupply !== undefined) return snap.cssvSupply;
  return undefined;
}

function isLegalOperatorSet(n: number): boolean {
  return n >= MIN_OPS && n <= MAX_OPS && n % 3 === 1;
}

export class SsvGhostState {
  // ─── Telemetry counters ────────────────────────────────────────────
  hardChecks = 0;
  softHits = 0;
  peakStickyVUnits = 0n;

  g0Failures = 0;
  g1Failures = 0;
  g2Failures = 0;
  g3Failures = 0;
  g4Failures = 0;
  g5Failures = 0;
  g6Failures = 0;
  g7Failures = 0;

  g10Hits = 0;
  g11Hits = 0;
  g12Hits = 0;
  g13Hits = 0;

  markDriftSamples = 0;
  lastMarkDriftBps = 0;
  peakMarkDriftBps = 0;
  lastMarkDriftAbs = 0n;

  /** Last hard failures (for dumps). */
  lastHardFailures: string[] = [];
  /** Last soft hits. */
  lastSoftHits: string[] = [];

  private lastSnap: SsvSnapshot | undefined;
  private lastAccEthPerShare: bigint | undefined;
  private lastAccKnown = false;

  /** Ingest a post-step snapshot (does not assert). */
  observe(snap: SsvSnapshot): void {
    this.lastSnap = snap;

    // Track sticky vUnits peaks (G10 class residual)
    for (const c of snap.clusters ?? []) {
      if (c.validatorCount === 0n && c.explicitVUnits > 0n) {
        if (c.explicitVUnits > this.peakStickyVUnits) {
          this.peakStickyVUnits = c.explicitVUnits;
        }
      }
    }

    // Optionally sample fee mark-drift when both sides present
    const fs = snap.feeShadow;
    if (
      fs?.shadowBalance !== undefined &&
      fs?.chainBalance !== undefined
    ) {
      this.sampleMarkDrift(fs.shadowBalance, fs.chainBalance);
    }
  }

  /**
   * G0–G7 hard conservation. Call after every successful domain action.
   * Missing snapshot fields skip the corresponding check (no false-fail).
   */
  checkHard(): HardCheckResult {
    this.hardChecks++;
    const failures: string[] = [];
    const snap = this.lastSnap;
    const tag = snap?.tag ? ` @ ${snap.tag}` : "";

    if (!snap) {
      this.lastHardFailures = [];
      return { ok: true, failures: [] };
    }

    // ── G0 packing ──────────────────────────────────────────────────
    for (const fee of snap.packedEthFees ?? []) {
      if (fee.isPacked && !packingOk(fee.amount, ETH_DEDUCTED)) {
        this.g0Failures++;
        failures.push(
          `G0 packing${tag}: ${fee.label ?? "eth_fee"}=${fee.amount} ` +
            `not divisible by ETH_DEDUCTED=${ETH_DEDUCTED} ` +
            `(remainder=${fee.amount % ETH_DEDUCTED})`,
        );
      }
    }
    for (const c of snap.clusters ?? []) {
      if (c.balanceIsPackedFee && !packingOk(c.balance, ETH_DEDUCTED)) {
        this.g0Failures++;
        failures.push(
          `G0 packing${tag}: cluster[${c.hash ?? "?"}] balance=${c.balance} ` +
            `not divisible by ETH_DEDUCTED=${ETH_DEDUCTED}`,
        );
      }
    }

    // ── G1 ETH conservation (HARD underfund only) ───────────────────
    if (snap.contractBalance !== undefined) {
      const liab = liabilitiesOf(snap);
      // Only hard-fail when we have at least one liability field populated
      // (avoid treating empty partial snaps as underfund of 0).
      const hasLiabFields =
        (snap.clusterBalances?.length ?? 0) > 0 ||
        (snap.operatorEarnings?.length ?? 0) > 0 ||
        snap.networkEarnings !== undefined ||
        snap.pendingStakingRewards !== undefined;
      if (hasLiabFields && snap.contractBalance < liab) {
        this.g1Failures++;
        failures.push(
          `G1 underfund${tag}: contractBalance=${snap.contractBalance} < ` +
            `liabilities=${liab} ` +
            `(clusters=${sumBigints(snap.clusterBalances)} ` +
            `ops=${sumBigints(snap.operatorEarnings)} ` +
            `network=${snap.networkEarnings ?? 0n} ` +
            `staking=${snap.pendingStakingRewards ?? 0n})`,
        );
      }
    }

    // ── G2 cSSV 1:1 ─────────────────────────────────────────────────
    if (snap.cssvSupply !== undefined && snap.stakedPrincipal !== undefined) {
      if (snap.cssvSupply !== snap.stakedPrincipal) {
        this.g2Failures++;
        failures.push(
          `G2 cssv 1:1${tag}: cssvSupply=${snap.cssvSupply} != ` +
            `stakedPrincipal=${snap.stakedPrincipal}`,
        );
      }
    }

    // ── G3 vUnits bounds (active validators only; empty sticky is soft G10) ─
    for (const c of snap.clusters ?? []) {
      if (c.explicitVUnits > 0n && c.validatorCount > 0n) {
        const floor = c.validatorCount * VUNITS_PER_VALIDATOR;
        if (c.explicitVUnits < floor) {
          this.g3Failures++;
          failures.push(
            `G3 vUnits floor${tag}: cluster[${c.hash ?? "?"}] ` +
              `explicitVUnits=${c.explicitVUnits} < ` +
              `validatorCount*${VUNITS_PER_VALIDATOR}=${floor}`,
          );
        }
      }
    }

    // ── G4 operator set shape ───────────────────────────────────────
    for (const n of snap.trackedOperatorSetSizes ?? []) {
      if (!isLegalOperatorSet(n)) {
        this.g4Failures++;
        failures.push(
          `G4 operator set${tag}: n=${n} not in [${MIN_OPS}..${MAX_OPS}] ` +
            `with n%3==1`,
        );
      }
    }

    // ── G5 dual-denom mutex (hard when proven) ──────────────────────
    for (const d of snap.dualDenomConflicts ?? []) {
      if (d.ssvActive && d.ethActive) {
        if (d.proven === true) {
          this.g5Failures++;
          failures.push(
            `G5 dual-denom mutex${tag}: cluster[${d.hash}] active SSV and ETH ` +
              `(IncorrectClusterState)`,
          );
        }
        // unproven → soft observation only (collected in checkSoft)
      }
    }

    // ── G6 accEthPerShare monotonic ─────────────────────────────────
    const totalCssv = totalCssvOf(snap);
    if (
      snap.accEthPerShare !== undefined &&
      totalCssv !== undefined &&
      totalCssv > 0n &&
      snap.feesSynced === true
    ) {
      if (this.lastAccKnown && this.lastAccEthPerShare !== undefined) {
        if (snap.accEthPerShare < this.lastAccEthPerShare) {
          this.g6Failures++;
          failures.push(
            `G6 accEthPerShare decrease${tag}: ` +
              `prev=${this.lastAccEthPerShare} now=${snap.accEthPerShare}`,
          );
        }
      }
      this.lastAccEthPerShare = snap.accEthPerShare;
      this.lastAccKnown = true;
    } else if (snap.accEthPerShare !== undefined && snap.feesSynced === true) {
      // Still track baseline when fees sync even if totalCssv==0
      this.lastAccEthPerShare = snap.accEthPerShare;
      this.lastAccKnown = true;
    }

    // ── G7 cluster balance non-negative ─────────────────────────────
    for (const c of snap.clusters ?? []) {
      if (c.balance < 0n) {
        this.g7Failures++;
        failures.push(
          `G7 cluster underflow${tag}: cluster[${c.hash ?? "?"}] balance=${c.balance}`,
        );
      }
    }
    for (const [i, bal] of (snap.clusterBalances ?? []).entries()) {
      if (bal < 0n) {
        this.g7Failures++;
        failures.push(`G7 cluster underflow${tag}: clusterBalances[${i}]=${bal}`);
      }
    }

    this.lastHardFailures = failures;
    return { ok: failures.length === 0, failures };
  }

  /**
   * Soft residual telemetry (G10–G13). Never alone fails a campaign.
   * Safe to call after observe; does not mutate hard counters beyond soft hits.
   */
  checkSoft(): SoftCheckResult {
    const hits: string[] = [];
    const snap = this.lastSnap;
    if (!snap) {
      this.lastSoftHits = [];
      return { hits: [] };
    }
    const tag = snap.tag ? ` @ ${snap.tag}` : "";

    // ── G10 sticky empty ────────────────────────────────────────────
    for (const c of snap.clusters ?? []) {
      if (c.validatorCount === 0n && c.explicitVUnits > 0n) {
        this.g10Hits++;
        this.softHits++;
        hits.push(
          `G10 sticky empty${tag}: cluster[${c.hash ?? "?"}] ` +
            `validatorCount=0 explicitVUnits=${c.explicitVUnits}`,
        );
      }
    }

    // ── G11 phantom migrate ─────────────────────────────────────────
    const pm = snap.phantomMigrate;
    if (
      pm &&
      pm.afterEmptyMigrate &&
      pm.operatorVUnitsDelta !== 0n &&
      !pm.hadValidators
    ) {
      this.g11Hits++;
      this.softHits++;
      hits.push(
        `G11 phantom migrate${tag}: operator vUnits delta=${pm.operatorVUnitsDelta} ` +
          `after empty migrate (no validators)`,
      );
    }

    // ── G12 empty cSSV fee orphan ───────────────────────────────────
    const totalCssv = totalCssvOf(snap);
    if (
      snap.networkFeesAccruedWhileEmptyCssv === true ||
      (totalCssv === 0n &&
        snap.networkEarnings !== undefined &&
        snap.networkEarnings > 0n &&
        // Only flag orphan path when explicitly noted or when feesSynced with empty supply
        snap.feesSynced === true)
    ) {
      // Prefer explicit flag; also catch feesSynced + empty supply + positive network earnings
      if (
        snap.networkFeesAccruedWhileEmptyCssv === true ||
        (totalCssv === 0n &&
          (snap.networkEarnings ?? 0n) > 0n &&
          snap.feesSynced === true)
      ) {
        this.g12Hits++;
        this.softHits++;
        hits.push(
          `G12 empty cSSV fee orphan${tag}: totalCssv=0 with network fees ` +
            `(earnings=${snap.networkEarnings ?? "flag"} / SEC-SSV-02)`,
        );
      }
    }

    // ── G5 soft (unproven dual-active) ──────────────────────────────
    for (const d of snap.dualDenomConflicts ?? []) {
      if (d.ssvActive && d.ethActive && d.proven !== true) {
        this.softHits++;
        hits.push(
          `G5 dual-denom soft${tag}: cluster[${d.hash}] appears active on SSV and ETH ` +
            `(unproven; IncorrectClusterState class)`,
        );
      }
    }

    // ── G13 soft underburn (orphan watermark) ───────────────────────
    if (snap.contractBalance !== undefined) {
      const liab = liabilitiesOf(snap);
      const hasLiabFields =
        (snap.clusterBalances?.length ?? 0) > 0 ||
        (snap.operatorEarnings?.length ?? 0) > 0 ||
        snap.networkEarnings !== undefined ||
        snap.pendingStakingRewards !== undefined;
      if (hasLiabFields && snap.contractBalance > liab) {
        const surplus = snap.contractBalance - liab;
        const threshold =
          liab > 0n
            ? (liab * UNDERBURN_BPS) / 10_000n
            : UNDERBURN_FLOOR_WEI;
        const floor =
          threshold > UNDERBURN_FLOOR_WEI ? threshold : UNDERBURN_FLOOR_WEI;
        if (surplus > floor) {
          this.g13Hits++;
          this.softHits++;
          hits.push(
            `G13 soft underburn${tag}: surplus=${surplus} ` +
              `(balance=${snap.contractBalance} liabilities=${liab})`,
          );
        }
      }
    }

    this.lastSoftHits = hits;
    return { hits };
  }

  /**
   * G13-style soft mark-drift between shadow fee settle and chain balance.
   * Integrates with shadow-ledger formulas (caller supplies both sides).
   * Never reverts; updates peakMarkDriftBps telemetry.
   *
   * @returns drift in basis points of max(shadow, chain, 1)
   */
  sampleMarkDrift(shadow: bigint, chain: bigint): number {
    const abs = shadow > chain ? shadow - chain : chain - shadow;
    this.lastMarkDriftAbs = abs;
    const denom = shadow > chain ? (shadow > 0n ? shadow : 1n) : chain > 0n ? chain : 1n;
    // bps; clamp to Number-safe range
    const bpsBig = (abs * 10_000n) / denom;
    const bps = bpsBig > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(bpsBig);
    this.lastMarkDriftBps = bps;
    if (bps > this.peakMarkDriftBps) this.peakMarkDriftBps = bps;
    this.markDriftSamples++;
    return bps;
  }

  /**
   * Convenience: observe + checkHard + checkSoft in one call.
   * Returns hard result; soft hits stored on instance.
   */
  step(snap: SsvSnapshot): HardCheckResult {
    this.observe(snap);
    const hard = this.checkHard();
    this.checkSoft();
    return hard;
  }

  /** Reset monotonic baseline (e.g. between isolated cells). */
  resetAccBaseline(): void {
    this.lastAccEthPerShare = undefined;
    this.lastAccKnown = false;
  }

  /** Full telemetry dump for campaign exit notes. */
  telemetry(): GhostTelemetry {
    return {
      hardChecks: this.hardChecks,
      softHits: this.softHits,
      peakStickyVUnits: this.peakStickyVUnits,
      g0Failures: this.g0Failures,
      g1Failures: this.g1Failures,
      g2Failures: this.g2Failures,
      g3Failures: this.g3Failures,
      g4Failures: this.g4Failures,
      g5Failures: this.g5Failures,
      g6Failures: this.g6Failures,
      g7Failures: this.g7Failures,
      g10Hits: this.g10Hits,
      g11Hits: this.g11Hits,
      g12Hits: this.g12Hits,
      g13Hits: this.g13Hits,
      markDriftSamples: this.markDriftSamples,
      lastMarkDriftBps: this.lastMarkDriftBps,
      peakMarkDriftBps: this.peakMarkDriftBps,
      lastMarkDriftAbs: this.lastMarkDriftAbs,
    };
  }
}

/** Module-level default ghost for execute-path wiring (shared walk). */
let sharedGhost: SsvGhostState | undefined;

export function getSharedGhost(): SsvGhostState {
  if (!sharedGhost) sharedGhost = new SsvGhostState();
  return sharedGhost;
}

export function resetSharedGhost(): SsvGhostState {
  sharedGhost = new SsvGhostState();
  return sharedGhost;
}

export function setSharedGhost(g: SsvGhostState): void {
  sharedGhost = g;
}
