/**
 * SSV Specter — Twin World Simulator (offline)
 *
 * Maintains two parallel *abstract* cluster ledgers (SSV legacy + ETH) and
 * applies isomorphic operator sequences. After each step, emits conservation
 * and asymmetry alerts. No chain required — pure model for planning and unit tests.
 *
 * On-chain campaigns should mirror these steps against harnesses and diff.
 */

import {
  effectiveVUnits,
  shadowEthFeeBurn,
  shadowSsvFeeBurn,
  ebToVUnits,
  type EthClusterSnapshot,
} from "../shadow-ledger/formulas.ts";

export interface TwinState {
  ssv: {
    validatorCount: bigint;
    balance: bigint; // packed-unpacked wei abstraction
    opIndex: bigint;
    netIndex: bigint;
    explicitVUnits: bigint; // stored even if unused for fees
  };
  eth: EthClusterSnapshot;
  opIndexGlobal: bigint;
  netIndexGlobal: bigint;
  alerts: string[];
}

export function freshTwin(initialBalance = 10n ** 18n): TwinState {
  return {
    ssv: {
      validatorCount: 0n,
      balance: initialBalance,
      opIndex: 0n,
      netIndex: 0n,
      explicitVUnits: 0n,
    },
    eth: {
      balance: initialBalance,
      index: 0n,
      networkFeeIndex: 0n,
      validatorCount: 0n,
      explicitVUnits: 0n,
      active: true,
    },
    opIndexGlobal: 0n,
    netIndexGlobal: 0n,
    alerts: [],
  };
}

export type TwinOp =
  | { op: "register" }
  | { op: "remove" }
  | { op: "empty" }
  | { op: "setEB"; wholeEth: bigint }
  | { op: "accrue"; opDelta: bigint; netDelta: bigint }
  | { op: "migrate" } // SSV → ETH abstract: copy sticky vUnits risk
  | { op: "observe" };

export function stepTwin(state: TwinState, action: TwinOp, track: "SSV" | "ETH" | "BOTH"): TwinState {
  const s = structuredClone(state) as TwinState;

  const applyRegister = (side: "ssv" | "eth") => {
    if (side === "ssv") s.ssv.validatorCount += 1n;
    else {
      s.eth.validatorCount += 1n;
    }
  };
  const applyRemove = (side: "ssv" | "eth") => {
    if (side === "ssv") {
      if (s.ssv.validatorCount > 0n) s.ssv.validatorCount -= 1n;
      // sticky: explicitVUnits NOT cleared on empty (SEC-SSV-05 model)
    } else {
      if (s.eth.validatorCount > 0n) s.eth.validatorCount -= 1n;
      if (s.eth.validatorCount === 0n) {
        // SEC-SSV-03 model: ETH empty resets to implicit
        s.eth.explicitVUnits = 0n;
      }
    }
  };

  switch (action.op) {
    case "register":
      if (track === "SSV" || track === "BOTH") applyRegister("ssv");
      if (track === "ETH" || track === "BOTH") applyRegister("eth");
      break;
    case "remove":
      if (track === "SSV" || track === "BOTH") applyRemove("ssv");
      if (track === "ETH" || track === "BOTH") applyRemove("eth");
      break;
    case "empty":
      while (s.ssv.validatorCount > 0n && (track === "SSV" || track === "BOTH")) applyRemove("ssv");
      while (s.eth.validatorCount > 0n && (track === "ETH" || track === "BOTH")) applyRemove("eth");
      break;
    case "setEB": {
      const v = ebToVUnits(action.wholeEth);
      if (track === "SSV" || track === "BOTH") s.ssv.explicitVUnits = v;
      if (track === "ETH" || track === "BOTH") s.eth.explicitVUnits = v;
      break;
    }
    case "accrue": {
      s.opIndexGlobal += action.opDelta;
      s.netIndexGlobal += action.netDelta;
      if (track === "SSV" || track === "BOTH") {
        const burn = shadowSsvFeeBurn(
          s.ssv.validatorCount,
          action.opDelta,
          action.netDelta
        );
        // abstract: burn in same unit space for model comparison
        s.ssv.balance = burn > s.ssv.balance ? 0n : s.ssv.balance - burn;
        s.ssv.opIndex = s.opIndexGlobal;
        s.ssv.netIndex = s.netIndexGlobal;
      }
      if (track === "ETH" || track === "BOTH") {
        const { newBalance } = shadowEthFeeBurn(s.eth, s.opIndexGlobal, s.netIndexGlobal);
        s.eth.balance = newBalance;
        s.eth.index = s.opIndexGlobal;
        s.eth.networkFeeIndex = s.netIndexGlobal;
      }
      break;
    }
    case "migrate": {
      // Model sticky inject: ETH opens with SSV sticky explicitVUnits even if count==0
      if (s.ssv.validatorCount === 0n && s.ssv.explicitVUnits > 0n) {
        s.alerts.push(
          `PHANTOM_RISK: migrate with empty SSV cluster but sticky vUnits=${s.ssv.explicitVUnits} (SEC-SSV-05 shape)`
        );
      }
      s.eth.validatorCount = s.ssv.validatorCount;
      s.eth.explicitVUnits = s.ssv.explicitVUnits; // sticky transfer model
      s.eth.balance = s.ssv.balance; // simplified
      s.eth.active = true;
      break;
    }
    case "observe": {
      const ssvVU = effectiveVUnits(s.ssv.explicitVUnits, s.ssv.validatorCount);
      const ethVU = effectiveVUnits(s.eth.explicitVUnits, s.eth.validatorCount);
      if (s.ssv.validatorCount === 0n && s.ssv.explicitVUnits !== 0n) {
        s.alerts.push(`STICKY_SSV: empty validators but explicitVUnits=${s.ssv.explicitVUnits}`);
      }
      if (s.eth.validatorCount === 0n && s.eth.explicitVUnits !== 0n) {
        s.alerts.push(`STICKY_ETH_UNEXPECTED: empty but explicitVUnits=${s.eth.explicitVUnits}`);
      }
      if (ssvVU !== ethVU && s.ssv.validatorCount === s.eth.validatorCount) {
        s.alerts.push(`VUNITS_DIVERGE: ssv=${ssvVU} eth=${ethVU} at equal validatorCount`);
      }
      break;
    }
  }
  return s;
}

export function runTwinScript(
  actions: { action: TwinOp; track: "SSV" | "ETH" | "BOTH" }[]
): TwinState {
  let s = freshTwin();
  for (const step of actions) {
    s = stepTwin(s, step.action, step.track);
  }
  s = stepTwin(s, { op: "observe" }, "BOTH");
  return s;
}

/** Canonical offline repro of SEC-SSV-05 shape. */
export function simulateSecSsv05Shape(): TwinState {
  return runTwinScript([
    { action: { op: "register" }, track: "SSV" },
    { action: { op: "setEB", wholeEth: 64n }, track: "SSV" },
    { action: { op: "accrue", opDelta: 100n, netDelta: 50n }, track: "SSV" },
    { action: { op: "empty" }, track: "SSV" },
    { action: { op: "migrate" }, track: "SSV" },
    { action: { op: "observe" }, track: "BOTH" },
  ]);
}
