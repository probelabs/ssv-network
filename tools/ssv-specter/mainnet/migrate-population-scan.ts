/**
 * SEC-SSV-05 live population helpers — event-based when logs available.
 *
 * ClusterMigratedToETH(owner, operatorIds, ethDeposited, ssvRefunded, effectiveBalance, cluster)
 * indicates residual migration surface already used.
 *
 * Usage (when RPC allows logs):
 *   MAINNET_RPC_URL=... FROM_BLOCK=24919770 \
 *   npx tsx tools/ssv-specter/mainnet/migrate-population-scan.ts
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { keccak256, toUtf8Bytes, id } from "ethers";

const RPC =
  process.env.MAINNET_RPC_URL ||
  process.env.ETH_RPC_URL ||
  "https://ethereum-rpc.publicnode.com";
const PROXY =
  process.env.SSV_NETWORK_PROXY ||
  "0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1";
const FROM = Number(process.env.FROM_BLOCK || "24919770");
const CHUNK = Number(process.env.CHUNK || "2000");

// topic0 for ClusterMigratedToETH — use full signature from interface
const MIGRATE_SIG =
  "ClusterMigratedToETH(address,uint64[],uint256,uint256,uint32,(uint32,uint64,uint64,bool,uint256))";

async function rpc(method: string, params: unknown[]): Promise<unknown> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const j = (await res.json()) as { result?: unknown; error?: { message: string } };
  if (j.error) throw new Error(j.error.message);
  return j.result;
}

async function main() {
  const topic0 = id(MIGRATE_SIG);
  const latestHex = (await rpc("eth_blockNumber", [])) as string;
  const latest = parseInt(latestHex, 16);
  const events: unknown[] = [];
  let errors = 0;

  for (let fr = FROM; fr <= latest; fr += CHUNK) {
    const to = Math.min(fr + CHUNK - 1, latest);
    try {
      const logs = (await rpc("eth_getLogs", [
        {
          address: PROXY,
          fromBlock: "0x" + fr.toString(16),
          toBlock: "0x" + to.toString(16),
          topics: [topic0],
        },
      ])) as unknown[];
      if (Array.isArray(logs)) events.push(...logs);
    } catch (e) {
      errors++;
      if (errors < 5) console.warn("chunk fail", fr, to, e);
      // shrink-friendly: continue
    }
  }

  const report = {
    rpc: RPC,
    proxy: PROXY,
    fromBlock: FROM,
    latest,
    topic0,
    migrateEventCount: events.length,
    errors,
    note:
      events.length === 0
        ? "zero events or log RPC limited — not proof of zero migrations"
        : "migrate events observed — residual surface has been used on-chain",
    sample: events.slice(0, 5),
  };

  const dir = join(dirname(fileURLToPath(import.meta.url)), "../reports");
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "sec-ssv-05-migrate-population.json");
  writeFileSync(path, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ migrateEventCount: events.length, errors, path }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
