/**
 * SSV Specter — Sticky-grammar path interpreter
 *
 * Runs offline twin (always) and optional live ChainHooks in lockstep.
 * Offline alerts after EMPTY / MIGRATE / SNAPSHOT surface SEC-SSV-03/05 shapes
 * before or alongside chain execution.
 */

import type { StickyPath, StickyTerminal } from "./paths.ts";
import { ebToVUnits } from "../shadow-ledger/formulas.ts";
import {
  freshTwin,
  stepTwin,
  type TwinOp,
  type TwinState,
} from "../twin-world/simulator.ts";
import {
  checkTwinGhostHard,
  getActiveWalkRecorder,
  twinToSnap,
  type WalkRecorder,
} from "../walks/walk-recorder.ts";

/** Optional live chain bindings — omit a hook to record skipped:no-hook. */
export type ChainHooks = {
  register?: () => Promise<void>;
  removeOne?: () => Promise<void>;
  empty?: () => Promise<void>;
  deposit?: () => Promise<void>;
  withdraw?: () => Promise<void>;
  liquidate?: () => Promise<void>;
  reactivate?: () => Promise<void>;
  migrate?: () => Promise<void>;
  /** 64 (EB_HIGH) or 2048 (EB_MAX) whole ETH total for the cluster EB update. */
  setEB?: (wholeEth: number) => Promise<void>;
  mine?: (blocks: number) => Promise<void>;
  snapshot?: () => Promise<Record<string, string>>;
};

/** Interpretation context: hooks + twin track preference. */
export type InterpretContext = {
  hooks?: ChainHooks;
  /**
   * Twin denomination track. Inferred from path id/tokens when omitted:
   * MIGRATE / SSV → SSV; ETH-EMPTY / LIQ / REACT → ETH; else ETH.
   */
  track?: "SSV" | "ETH" | "BOTH";
  /** Blocks advanced per MINE token (default 100). */
  mineBlocks?: number;
  /** Accrue deltas applied to twin on MINE (default op=100, net=50). */
  mineAccrue?: { opDelta: bigint; netDelta: bigint };
  /**
   * Optional walk recorder (Tare WalkRecorder port). When set, each step
   * records {action, pre/post snap, ghostHardOk, softHits}. Falls back to
   * module-level setActiveWalkRecorder if omitted.
   */
  walkRecorder?: WalkRecorder;
  /** If true, dumpWalk to reports/walks/ when any step has ghostHardOk=false. */
  dumpOnGhostFail?: boolean;
};

export type StepStatus = "ok" | "skipped" | "error";

export type InterpretStep = {
  token: StickyTerminal;
  status: StepStatus;
  detail: string;
};

export type InterpretReport = {
  pathId: string;
  steps: InterpretStep[];
  alerts: string[];
  offlineTwin: TwinState;
  snapshots: Record<string, string>[];
  track: "SSV" | "ETH" | "BOTH";
  /** True when every recorded twin step passed hard ghost check. */
  ghostHardOk: boolean;
  /** Soft residual hits collected across the walk. */
  softHits: string[];
  /** Path written if dumpOnGhostFail fired. */
  walkDumpPath?: string;
};

const ALERT_TOKENS = new Set<StickyTerminal>(["EMPTY", "MIGRATE", "SNAPSHOT"]);

const DEFAULT_MINE_BLOCKS = 100;
const DEFAULT_ACCRUE = { opDelta: 100n, netDelta: 50n };

export function inferTwinTrack(path: StickyPath): "SSV" | "ETH" | "BOTH" {
  const id = path.id.toUpperCase();
  if (id.includes("ETH-EMPTY") || id.includes("LIQ") || id.includes("REACT")) {
    return "ETH";
  }
  if (id.includes("SSV") || path.tokens.includes("MIGRATE")) {
    return "SSV";
  }
  return "ETH";
}

/** Map a sticky terminal to a twin op (null = no twin mutation). */
export function tokenToTwinOp(
  token: StickyTerminal,
  mineAccrue: { opDelta: bigint; netDelta: bigint } = DEFAULT_ACCRUE,
): TwinOp | null {
  switch (token) {
    case "REG":
      return { op: "register" };
    case "REM":
      return { op: "remove" };
    case "EMPTY":
      return { op: "empty" };
    case "MIGRATE":
      return { op: "migrate" };
    case "EB_HIGH":
      return { op: "setEB", wholeEth: 64n };
    case "EB_MAX":
      return { op: "setEB", wholeEth: 2048n };
    case "MINE":
      return { op: "accrue", opDelta: mineAccrue.opDelta, netDelta: mineAccrue.netDelta };
    case "SNAPSHOT":
      return { op: "observe" };
    case "DEP":
    case "WDW":
    case "LIQ":
    case "REACT":
      return null;
    default: {
      const _x: never = token;
      void _x;
      return null;
    }
  }
}

function hookForToken(
  token: StickyTerminal,
  hooks: ChainHooks | undefined,
): { name: keyof ChainHooks; run: () => Promise<unknown> } | null {
  if (!hooks) return null;
  switch (token) {
    case "REG":
      return hooks.register ? { name: "register", run: () => hooks.register!() } : null;
    case "REM":
      return hooks.removeOne ? { name: "removeOne", run: () => hooks.removeOne!() } : null;
    case "EMPTY":
      return hooks.empty ? { name: "empty", run: () => hooks.empty!() } : null;
    case "DEP":
      return hooks.deposit ? { name: "deposit", run: () => hooks.deposit!() } : null;
    case "WDW":
      return hooks.withdraw ? { name: "withdraw", run: () => hooks.withdraw!() } : null;
    case "LIQ":
      return hooks.liquidate ? { name: "liquidate", run: () => hooks.liquidate!() } : null;
    case "REACT":
      return hooks.reactivate ? { name: "reactivate", run: () => hooks.reactivate!() } : null;
    case "MIGRATE":
      return hooks.migrate ? { name: "migrate", run: () => hooks.migrate!() } : null;
    case "EB_HIGH":
      return hooks.setEB ? { name: "setEB", run: () => hooks.setEB!(64) } : null;
    case "EB_MAX":
      return hooks.setEB ? { name: "setEB", run: () => hooks.setEB!(2048) } : null;
    case "MINE":
      return hooks.mine
        ? { name: "mine", run: () => hooks.mine!(DEFAULT_MINE_BLOCKS) }
        : null;
    case "SNAPSHOT":
      return hooks.snapshot ? { name: "snapshot", run: () => hooks.snapshot!() } : null;
    default: {
      const _x: never = token;
      void _x;
      return null;
    }
  }
}

function collectAlertDelta(before: TwinState, after: TwinState): string[] {
  if (after.alerts.length <= before.alerts.length) return [];
  return after.alerts.slice(before.alerts.length);
}

function isInterpretContext(v: unknown): v is InterpretContext {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    "hooks" in o ||
    "track" in o ||
    "mineBlocks" in o ||
    "mineAccrue" in o ||
    "walkRecorder" in o ||
    "dumpOnGhostFail" in o
  );
}

/**
 * Interpret a sticky path: offline twin always advances; live hooks run when provided.
 * Optional walkRecorder records pre/post snaps + ghostHardOk/softHits per step.
 */
export async function interpretPath(
  path: StickyPath,
  hooksOrCtx?: ChainHooks | InterpretContext,
): Promise<InterpretReport> {
  const ctx: InterpretContext = isInterpretContext(hooksOrCtx)
    ? hooksOrCtx
    : { hooks: hooksOrCtx as ChainHooks | undefined };

  const hooks = ctx.hooks;
  const track = ctx.track ?? inferTwinTrack(path);
  const mineBlocks = ctx.mineBlocks ?? DEFAULT_MINE_BLOCKS;
  const mineAccrue = ctx.mineAccrue ?? DEFAULT_ACCRUE;
  const recorder = ctx.walkRecorder ?? getActiveWalkRecorder();
  const dumpOnGhostFail = ctx.dumpOnGhostFail ?? false;

  let twin = freshTwin();
  const steps: InterpretStep[] = [];
  const alerts: string[] = [];
  const snapshots: Record<string, string>[] = [];
  const softHitsAll: string[] = [];
  let ghostHardOk = true;
  let walkDumpPath: string | undefined;
  let stepIdx = 0;

  const recordStep = (token: StickyTerminal, pre: TwinState, post: TwinState, detail: string) => {
    if (!recorder) return;
    const ghost = checkTwinGhostHard(post);
    if (!ghost.ok) ghostHardOk = false;
    for (const h of ghost.softHits) {
      if (!softHitsAll.includes(h)) softHitsAll.push(h);
    }
    recorder.record({
      step: stepIdx++,
      action: token,
      preSnap: twinToSnap(pre),
      postSnap: twinToSnap(post),
      ghostHardOk: ghost.ok,
      softHits: ghost.softHits,
      detail,
    });
    if (!ghost.ok && dumpOnGhostFail && !walkDumpPath) {
      walkDumpPath = recorder.dumpWalk(`ghost-fail-${path.id}`);
    }
  };

  for (const token of path.tokens) {
    const preTwin = twin;
    const alertsBefore = twin;
    const twinOp = tokenToTwinOp(token, mineAccrue);
    if (twinOp) {
      twin = stepTwin(twin, twinOp, track);
    }

    // Force observe-shaped alerts after EMPTY / MIGRATE even if twin op already ran
    if (ALERT_TOKENS.has(token)) {
      if (token === "EMPTY" || token === "MIGRATE") {
        twin = stepTwin(twin, { op: "observe" }, "BOTH");
      }
      for (const a of collectAlertDelta(alertsBefore, twin)) {
        alerts.push(a);
      }
      // Also surface any alerts the migrate op itself pushed
      if (token === "MIGRATE") {
        for (const a of twin.alerts) {
          if (!alerts.includes(a)) alerts.push(a);
        }
      }
    }

    const hook = hookForToken(token, hooks);
    // MINE uses ctx.mineBlocks when hook present
    if (token === "MINE" && hooks?.mine) {
      try {
        await hooks.mine(mineBlocks);
        const detail = `live:mine(${mineBlocks}); twin:accrue(op=${mineAccrue.opDelta},net=${mineAccrue.netDelta})`;
        steps.push({ token, status: "ok", detail });
        recordStep(token, preTwin, twin, detail);
      } catch (err) {
        const detail = `live:mine error: ${err instanceof Error ? err.message : String(err)}`;
        steps.push({ token, status: "error", detail });
        recordStep(token, preTwin, twin, detail);
      }
      continue;
    }

    if (!hook) {
      const twinNote = twinOp ? `twin:${twinOp.op}` : "twin:noop";
      const detail = `skipped:no-hook; ${twinNote}`;
      steps.push({ token, status: "skipped", detail });
      recordStep(token, preTwin, twin, detail);
      continue;
    }

    try {
      const result = await hook.run();
      let detail = `live:${hook.name}`;
      if (token === "SNAPSHOT" && result && typeof result === "object") {
        const snap = result as Record<string, string>;
        snapshots.push(snap);
        detail += ` ${JSON.stringify(snap)}`;
      }
      if (twinOp) detail += `; twin:${twinOp.op}`;
      // Annotate EB mapping with shadow formula
      if (token === "EB_HIGH" || token === "EB_MAX") {
        const whole = token === "EB_HIGH" ? 64n : 2048n;
        detail += `; vUnits=${ebToVUnits(whole)}`;
      }
      steps.push({ token, status: "ok", detail });
      recordStep(token, preTwin, twin, detail);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // Hooks may throw skipped:no-hook when harness lacks API — honest skip
      if (msg.includes("skipped:no-hook")) {
        steps.push({ token, status: "skipped", detail: msg });
        recordStep(token, preTwin, twin, msg);
      } else {
        const detail = `live:${hook.name} error: ${msg}`;
        steps.push({ token, status: "error", detail });
        recordStep(token, preTwin, twin, detail);
      }
    }
  }

  // Final observe if path did not end on SNAPSHOT
  if (path.tokens[path.tokens.length - 1] !== "SNAPSHOT") {
    const before = twin;
    twin = stepTwin(twin, { op: "observe" }, "BOTH");
    for (const a of collectAlertDelta(before, twin)) {
      alerts.push(a);
    }
  }

  // Final soft hits from twin
  const finalGhost = checkTwinGhostHard(twin);
  if (!finalGhost.ok) ghostHardOk = false;
  for (const h of finalGhost.softHits) {
    if (!softHitsAll.includes(h)) softHitsAll.push(h);
  }

  return {
    pathId: path.id,
    steps,
    alerts,
    offlineTwin: twin,
    snapshots,
    track,
    ghostHardOk,
    softHits: softHitsAll,
    walkDumpPath,
  };
}

/** Convenience: pure offline interpretation (no chain). */
export async function interpretPathOffline(path: StickyPath): Promise<InterpretReport> {
  return interpretPath(path, { track: inferTwinTrack(path) });
}
