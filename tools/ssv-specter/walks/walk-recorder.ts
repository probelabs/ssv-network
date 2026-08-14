/**
 * SSV Specter — Walk Recorder (Tare WalkRecorder port)
 *
 * Ring buffer of the last CAP sticky / pen-test steps. On ghost hard fail
 * (or explicit dumpWalk) emits a JSON replay sketch under
 * tools/ssv-specter/reports/walks/ for hand-minimization into CX_* tests.
 *
 * Port of tare domain_fuzzer/tools/WalkRecorder.sol to TypeScript offline walks.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { StickyTerminal } from "../sticky-grammar/paths.ts";
import type { TwinState } from "../twin-world/simulator.ts";

/** Capacity of the ring (last N steps retained). Mirrors Tare CAP=64. */
export const WALK_CAP = 64;

/** Compact twin observation for pre/post snaps (serializable). */
export type WalkSnap = {
  ssvVc: string;
  ethVc: string;
  ssvVUnits: string;
  ethVUnits: string;
  ssvBal: string;
  ethBal: string;
  alertCount: number;
  lastAlerts: string[];
};

export type WalkStep = {
  step: number;
  action: StickyTerminal | string;
  preSnap?: WalkSnap;
  postSnap?: WalkSnap;
  /** Hard ghost conservation / twin hard identity held after this step. */
  ghostHardOk: boolean;
  /** Soft residual hits (undercharge bps, sticky residual, skip telemetry, …). */
  softHits: string[];
  /** Optional free-form detail (hook status, twin op, …). */
  detail?: string;
};

export type WalkDump = {
  reason: string;
  dumpedAt: string;
  total: number;
  retained: number;
  cap: number;
  steps: WalkStep[];
  /** Chronological action string for quick paste into sticky path tokens. */
  replaySketch: string[];
};

export function twinToSnap(twin: TwinState): WalkSnap {
  return {
    ssvVc: twin.ssv.validatorCount.toString(),
    ethVc: twin.eth.validatorCount.toString(),
    ssvVUnits: twin.ssv.explicitVUnits.toString(),
    ethVUnits: twin.eth.explicitVUnits.toString(),
    ssvBal: twin.ssv.balance.toString(),
    ethBal: twin.eth.balance.toString(),
    alertCount: twin.alerts.length,
    lastAlerts: twin.alerts.slice(-3),
  };
}

/**
 * In-memory ring buffer of walk steps.
 */
export class WalkRecorder {
  readonly cap: number;
  private ring: WalkStep[] = [];
  private next = 0;
  private filled = 0;
  total = 0;

  constructor(cap: number = WALK_CAP) {
    this.cap = cap;
    this.ring = new Array(cap);
  }

  /** Append one step; overwrites oldest when full. */
  record(step: Omit<WalkStep, "step"> & { step?: number }): void {
    const full: WalkStep = {
      step: step.step ?? this.total,
      action: step.action,
      preSnap: step.preSnap,
      postSnap: step.postSnap,
      ghostHardOk: step.ghostHardOk,
      softHits: step.softHits ?? [],
      detail: step.detail,
    };
    this.ring[this.next % this.cap] = full;
    this.next++;
    this.total++;
    if (this.filled < this.cap) this.filled++;
  }

  /** Chronological retained window (0 = oldest retained). */
  at(i: number): WalkStep {
    if (i < 0 || i >= this.filled) throw new Error(`WalkRecorder: OOB index ${i}`);
    if (this.filled < this.cap) return this.ring[i]!;
    return this.ring[(this.next + i) % this.cap]!;
  }

  /** All retained steps in chronological order. */
  retained(): WalkStep[] {
    const out: WalkStep[] = [];
    for (let i = 0; i < this.filled; i++) out.push(this.at(i));
    return out;
  }

  get retainedCount(): number {
    return this.filled;
  }

  clear(): void {
    this.ring = new Array(this.cap);
    this.next = 0;
    this.filled = 0;
    this.total = 0;
  }

  /** Build dump object without writing. */
  toDump(reason: string): WalkDump {
    const steps = this.retained();
    return {
      reason,
      dumpedAt: new Date().toISOString(),
      total: this.total,
      retained: this.filled,
      cap: this.cap,
      steps,
      replaySketch: steps.map((s) => String(s.action)),
    };
  }

  /**
   * Dump walk JSON under tools/ssv-specter/reports/walks/.
   * @param pathOrReason absolute path ending in .json, or short reason tag (filename stem)
   * @returns absolute path written
   */
  dumpWalk(pathOrReason: string): string {
    const dump = this.toDump(pathOrReason);
    let outPath: string;
    if (pathOrReason.startsWith("/") && pathOrReason.endsWith(".json")) {
      outPath = pathOrReason;
    } else if (pathOrReason.endsWith(".json") && pathOrReason.includes("/")) {
      // relative path with directory — resolve under walks dir parent if not absolute
      outPath = pathOrReason.startsWith("/")
        ? pathOrReason
        : join(defaultWalksDir(), "..", pathOrReason); // rarely used
      // Prefer: if caller passes full relative from repo, they should use absolute
      outPath = join(process.cwd(), pathOrReason);
    } else {
      const reportsDir = defaultWalksDir();
      mkdirSync(reportsDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      outPath = join(reportsDir, `${sanitize(pathOrReason)}-${stamp}.json`);
    }

    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, JSON.stringify(dump, null, 2) + "\n");
    return outPath;
  }
}

function sanitize(s: string): string {
  return s.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 80) || "walk";
}

function defaultWalksDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, "..", "reports", "walks");
}

/** Module-level recorder for optional interpreter hook. */
let activeRecorder: WalkRecorder | null = null;

export function setActiveWalkRecorder(r: WalkRecorder | null): void {
  activeRecorder = r;
}

export function getActiveWalkRecorder(): WalkRecorder | null {
  return activeRecorder;
}

/**
 * Hard ghost check on twin state (portable offline identities).
 * Soft residuals are returned separately and never alone fail CI.
 */
export function checkTwinGhostHard(twin: TwinState): { ok: boolean; softHits: string[] } {
  const softHits: string[] = [];
  // Hard: non-negative balances and validator counts
  if (twin.ssv.balance < 0n || twin.eth.balance < 0n) {
    return { ok: false, softHits: ["negative_balance"] };
  }
  if (twin.ssv.validatorCount < 0n || twin.eth.validatorCount < 0n) {
    return { ok: false, softHits: ["negative_vc"] };
  }
  // Soft: sticky SSV residual after empty (SEC-SSV-05 shape — residual, not hard fail offline)
  if (twin.ssv.validatorCount === 0n && twin.ssv.explicitVUnits > 0n) {
    softHits.push("sticky_ssv_vunits_after_empty");
  }
  // Soft: ETH empty should reset (if model violated, soft hit for telemetry)
  if (twin.eth.validatorCount === 0n && twin.eth.explicitVUnits > 0n) {
    softHits.push("eth_empty_did_not_reset_vunits");
  }
  // Soft: phantom alerts present
  for (const a of twin.alerts) {
    if (/PHANTOM|STICKY/i.test(a)) softHits.push(`alert:${a.slice(0, 48)}`);
  }
  return { ok: true, softHits };
}
