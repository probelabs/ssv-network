/**
 * SEC-SSV-01 live residual scanner (pen-test / Specter mainnet bind)
 *
 * Enumerates operator fee declarations via views.getOperatorDeclaredFee and
 * classifies vs UPGRADE_TIMESTAMP + current time.
 *
 * Usage:
 *   MAINNET_RPC_URL=https://ethereum.publicnode.com \
 *   npx tsx tools/ssv-specter/mainnet/fee-request-live-scan.ts
 *
 * Env:
 *   MAINNET_RPC_URL / ETH_RPC_URL  — required
 *   SSV_VIEWS                      — default mainnet views
 *   UPGRADE_TIMESTAMP              — default 1776672000
 *   MAX_OPERATOR_ID                — default 2300
 *   PARALLEL                       — default 25
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RPC =
  process.env.MAINNET_RPC_URL ||
  process.env.ETH_RPC_URL ||
  "https://ethereum.publicnode.com";
const VIEWS =
  process.env.SSV_VIEWS || "0xafE830B6Ee262ba11cce5F32fDCd760FFE6a66e4";
const UPGRADE = Number(process.env.UPGRADE_TIMESTAMP || "1776672000");
const MAX_ID = Number(process.env.MAX_OPERATOR_ID || "2300");
const PARALLEL = Number(process.env.PARALLEL || "25");

type Row = {
  id: number;
  fee: bigint;
  begin: number;
  end: number;
  class:
    | "blocked_legacy_guard"
    | "pass_guard_open"
    | "pass_guard_not_yet"
    | "pass_guard_expired"
    | "none";
};

async function ethCall(data: string): Promise<string> {
  const body = {
    jsonrpc: "2.0",
    id: 1,
    method: "eth_call",
    params: [{ to: VIEWS, data }, "latest"],
  };
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = (await res.json()) as { result?: string; error?: { message: string } };
  if (j.error) throw new Error(j.error.message);
  if (!j.result) throw new Error("no result");
  return j.result;
}

function encodeUint64(id: number): string {
  return id.toString(16).padStart(64, "0");
}

function decodeDeclared(hex: string): {
  isDeclared: boolean;
  fee: bigint;
  begin: number;
  end: number;
} {
  const h = hex.startsWith("0x") ? hex.slice(2) : hex;
  // abi encode: bool, uint256, uint64, uint64 — each 32 bytes
  const isDeclared = BigInt("0x" + h.slice(0, 64)) !== 0n;
  const fee = BigInt("0x" + h.slice(64, 128));
  const begin = Number(BigInt("0x" + h.slice(128, 192)));
  const end = Number(BigInt("0x" + h.slice(192, 256)));
  return { isDeclared, fee, begin, end };
}

function classify(begin: number, end: number, now: number): Row["class"] {
  if (begin <= UPGRADE) return "blocked_legacy_guard";
  if (now < begin) return "pass_guard_not_yet";
  if (now > end) return "pass_guard_expired";
  return "pass_guard_open";
}

async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (t: T) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

async function main() {
  const { keccak256, toUtf8Bytes } = await import("ethers");
  const sel = keccak256(toUtf8Bytes("getOperatorDeclaredFee(uint64)")).slice(0, 10);

  // block timestamp
  const bnBody = {
    jsonrpc: "2.0",
    id: 1,
    method: "eth_getBlockByNumber",
    params: ["latest", false],
  };
  const bnRes = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(bnBody),
  });
  const bnJ = (await bnRes.json()) as {
    result?: { timestamp: string; number: string };
    error?: { message: string };
  };
  if (!bnJ.result?.timestamp) {
    throw new Error(`eth_getBlockByNumber failed: ${JSON.stringify(bnJ)}`);
  }
  const now = parseInt(bnJ.result.timestamp, 16);
  const blockNumber = parseInt(bnJ.result.number, 16);

  const ids = Array.from({ length: MAX_ID }, (_, i) => i + 1);
  const rows: Row[] = [];

  await mapPool(ids, PARALLEL, async (id) => {
    try {
      const data = sel + encodeUint64(id);
      const raw = await ethCall(data);
      const d = decodeDeclared(raw);
      if (!d.isDeclared) return;
      rows.push({
        id,
        fee: d.fee,
        begin: d.begin,
        end: d.end,
        class: classify(d.begin, d.end, now),
      });
    } catch {
      // skip
    }
  });

  const summary = {
    rpc: RPC,
    views: VIEWS,
    upgradeTimestamp: UPGRADE,
    now,
    blockNumber,
    maxOperatorIdScanned: MAX_ID,
    declared: rows.length,
    byClass: {
      blocked_legacy_guard: rows.filter((r) => r.class === "blocked_legacy_guard").length,
      pass_guard_open: rows.filter((r) => r.class === "pass_guard_open").length,
      pass_guard_not_yet: rows.filter((r) => r.class === "pass_guard_not_yet").length,
      pass_guard_expired: rows.filter((r) => r.class === "pass_guard_expired").length,
    },
    open: rows.filter((r) => r.class === "pass_guard_open"),
    passGuardAll: rows.filter((r) => r.class.startsWith("pass_guard")),
    all: rows.sort((a, b) => a.id - b.id).map((r) => ({
      ...r,
      fee: r.fee.toString(),
    })),
  };

  const __dir = dirname(fileURLToPath(import.meta.url));
  const outDir = join(__dir, "../../ssv-specter/reports");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "sec-ssv-01-live-fee-scan.json");
  writeFileSync(outPath, JSON.stringify(summary, null, 2));

  console.log(JSON.stringify(summary.byClass, null, 2));
  console.log("open_windows:", summary.open.length);
  console.log("pass_guard_total:", summary.passGuardAll.length);
  console.log("declared:", summary.declared);
  console.log("wrote", outPath);

  if (summary.open.length > 0) {
    console.log("LIVE_RESIDUAL_OPEN", JSON.stringify(summary.open, null, 2));
    process.exitCode = 2; // signal: live residual present
  } else {
    console.log("LIVE_RESIDUAL_CLOSED_ON_SCAN");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
