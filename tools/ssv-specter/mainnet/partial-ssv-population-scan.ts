/**
 * PARTIAL residual population scan (mainnet)
 *
 * Goal: find unmigrated VERSION_SSV clusters with validatorCount >= 2
 * (precondition for SEC-SSV-05 PARTIAL incomplete-fix residual).
 *
 * Strategy:
 *  1) Blockscout logs: ClusterMigratedToETH → set of migrated cluster keys
 *  2) Blockscout logs: ValidatorAdded / ValidatorRemoved → reconstruct (owner, ops) net vc
 *  3) eth_call views.getClusterAssetType + getBalanceSSV for candidates still SSV with vc>=2
 *
 * Usage:
 *   BS_API_KEY=... MAINNET_RPC_URL=... npx tsx tools/ssv-specter/mainnet/partial-ssv-population-scan.ts
 */

import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  id,
  AbiCoder,
  Interface,
  JsonRpcProvider,
  keccak256,
  solidityPackedKeccak256,
  getAddress,
} from "ethers";

const RPC =
  process.env.MAINNET_RPC_URL ||
  process.env.ETH_RPC_URL ||
  "https://ethereum-rpc.publicnode.com";
const PROXY =
  process.env.SSV_NETWORK_PROXY ||
  "0xDD9BC35aE942eF0cFa76930954a156B3fF30a4E1";
const VIEWS =
  process.env.SSV_NETWORK_VIEWS ||
  "0xafE830B6Ee262ba11cce5F32fDCd760FFE6a66e4";
const FROM = Number(process.env.FROM_BLOCK || "24919770"); // v2 upgrade-ish
const BS =
  process.env.BLOCKSCOUT_API ||
  "https://eth.blockscout.com/api";
const BS_KEY = process.env.BS_API_KEY || process.env.BLOCKSCOUT_API_KEY || "";

const TOPIC_MIGRATE = id(
  "ClusterMigratedToETH(address,uint64[],uint256,uint256,uint32,(uint32,uint64,uint64,bool,uint256))",
);
const TOPIC_ADDED = id(
  "ValidatorAdded(address,uint64[],bytes,bytes,(uint32,uint64,uint64,bool,uint256))",
);
const TOPIC_REMOVED = id(
  "ValidatorRemoved(address,uint64[],bytes,(uint32,uint64,uint64,bool,uint256))",
);

const viewsIface = new Interface([
  "function getClusterAssetType(address,uint64[]) view returns (uint8)",
  "function getBalanceSSV(address,uint64[],(uint32,uint64,uint64,bool,uint256)) view returns (uint256)",
  "function getEffectiveBalance(address,uint64[],(uint32,uint64,uint64,bool,uint256)) view returns (uint32)",
]);

type ClusterKey = string;

function clusterKey(owner: string, ops: bigint[]): ClusterKey {
  return `${owner.toLowerCase()}|${ops.map((o) => o.toString()).join(",")}`;
}

async function bsGetLogs(topic0: string, fromBlock: number): Promise<any[]> {
  const all: any[] = [];
  let page = 1;
  const offset = 1000;
  for (;;) {
    const url = new URL(BS);
    url.searchParams.set("module", "logs");
    url.searchParams.set("action", "getLogs");
    url.searchParams.set("fromBlock", String(fromBlock));
    url.searchParams.set("toBlock", "latest");
    url.searchParams.set("address", PROXY);
    url.searchParams.set("topic0", topic0);
    url.searchParams.set("page", String(page));
    url.searchParams.set("offset", String(offset));
    if (BS_KEY) url.searchParams.set("apikey", BS_KEY);

    const res = await fetch(url.toString());
    const j = (await res.json()) as { status?: string; result?: any; message?: string };
    const batch = Array.isArray(j.result) ? j.result : [];
    all.push(...batch);
    if (batch.length < offset) break;
    page++;
    if (page > 50) break; // safety
    await new Promise((r) => setTimeout(r, 200));
  }
  return all;
}

/** Decode non-indexed data tail: cluster is last tuple in many events */
function decodeClusterFromData(data: string): {
  validatorCount: number;
  active: boolean;
  balance: bigint;
} | null {
  try {
    // ClusterMigratedToETH data: ethDeposited, ssvRefunded, effectiveBalance, cluster
    // ValidatorAdded data: publicKey, shares, cluster — variable length bytes first
    // Safer: use abi decode with known layouts per event below
    return null;
  } catch {
    return null;
  }
}

const coder = AbiCoder.defaultAbiCoder();

/** Blockscout sometimes pads topics with null — ethers parseLog requires clean topics. */
function cleanTopics(topics: (string | null | undefined)[]): string[] {
  return (topics || []).filter((t): t is string => !!t && t !== "null");
}

function decodeMigrate(log: any): {
  owner: string;
  ops: bigint[];
  ethDeposited: bigint;
  vc: number;
} | null {
  try {
    const iface = new Interface([
      "event ClusterMigratedToETH(address indexed owner,uint64[] operatorIds,uint256 ethDeposited,uint256 ssvRefunded,uint32 effectiveBalance,(uint32 validatorCount,uint64 networkFeeIndex,uint64 index,bool active,uint256 balance) cluster)",
    ]);
    const parsed = iface.parseLog({
      topics: cleanTopics(log.topics),
      data: log.data,
    });
    if (!parsed) return null;
    const owner = getAddress(parsed.args[0]);
    const ops = (parsed.args[1] as bigint[]).map(BigInt);
    const ethDeposited = BigInt(parsed.args[2]);
    const cluster = parsed.args[5];
    const vc = Number(cluster.validatorCount ?? cluster[0]);
    return { owner, ops, ethDeposited, vc };
  } catch {
    return null;
  }
}

function decodeAdded(log: any): {
  owner: string;
  ops: bigint[];
  vc: number;
} | null {
  try {
    const iface = new Interface([
      "event ValidatorAdded(address indexed owner,uint64[] operatorIds,bytes publicKey,bytes shares,(uint32 validatorCount,uint64 networkFeeIndex,uint64 index,bool active,uint256 balance) cluster)",
    ]);
    const parsed = iface.parseLog({
      topics: cleanTopics(log.topics),
      data: log.data,
    });
    if (!parsed) return null;
    const owner = getAddress(parsed.args[0]);
    const ops = (parsed.args[1] as bigint[]).map(BigInt);
    const cluster = parsed.args[4];
    const vc = Number(cluster.validatorCount ?? cluster[0]);
    return { owner, ops, vc };
  } catch {
    return null;
  }
}

function decodeRemoved(log: any): {
  owner: string;
  ops: bigint[];
  vc: number;
} | null {
  try {
    const iface = new Interface([
      "event ValidatorRemoved(address indexed owner,uint64[] operatorIds,bytes publicKey,(uint32 validatorCount,uint64 networkFeeIndex,uint64 index,bool active,uint256 balance) cluster)",
    ]);
    const parsed = iface.parseLog({
      topics: cleanTopics(log.topics),
      data: log.data,
    });
    if (!parsed) return null;
    const owner = getAddress(parsed.args[0]);
    const ops = (parsed.args[1] as bigint[]).map(BigInt);
    const cluster = parsed.args[3];
    const vc = Number(cluster.validatorCount ?? cluster[0]);
    return { owner, ops, vc };
  } catch {
    return null;
  }
}

async function main() {
  console.log("Fetching Blockscout logs (migrate / added / removed)...");
  const [migrateLogs, addedLogs, removedLogs] = await Promise.all([
    bsGetLogs(TOPIC_MIGRATE, FROM),
    bsGetLogs(TOPIC_ADDED, FROM),
    bsGetLogs(TOPIC_REMOVED, FROM),
  ]);

  const migrated = new Set<ClusterKey>();
  let migrateDecodeOk = 0;
  for (const log of migrateLogs) {
    const d = decodeMigrate(log);
    if (!d) continue;
    migrateDecodeOk++;
    migrated.add(clusterKey(d.owner, d.ops));
  }

  // Latest cluster state from last add/remove event per key
  type State = { owner: string; ops: bigint[]; vc: number; lastBlock: number };
  const latest = new Map<ClusterKey, State>();

  function touch(
    owner: string,
    ops: bigint[],
    vc: number,
    blockNum: number,
  ) {
    const k = clusterKey(owner, ops);
    const prev = latest.get(k);
    if (!prev || blockNum >= prev.lastBlock) {
      latest.set(k, { owner, ops, vc, lastBlock: blockNum });
    }
  }

  let addOk = 0;
  let remOk = 0;
  for (const log of addedLogs) {
    const d = decodeAdded(log);
    if (!d) continue;
    addOk++;
    const bn = parseInt(log.blockNumber, 16);
    touch(d.owner, d.ops, d.vc, bn);
  }
  for (const log of removedLogs) {
    const d = decodeRemoved(log);
    if (!d) continue;
    remOk++;
    const bn = parseInt(log.blockNumber, 16);
    touch(d.owner, d.ops, d.vc, bn);
  }

  // Candidates: not migrated, last known vc >= 2
  const candidates = [...latest.values()].filter(
    (s) => s.vc >= 2 && !migrated.has(clusterKey(s.owner, s.ops)),
  );

  const provider = new JsonRpcProvider(RPC);
  const views = {
    async assetType(owner: string, ops: bigint[]) {
      const data = viewsIface.encodeFunctionData("getClusterAssetType", [
        owner,
        ops,
      ]);
      const raw = await provider.call({ to: VIEWS, data });
      return Number(BigInt(raw));
    },
    async effectiveBalance(
      owner: string,
      ops: bigint[],
      cluster: {
        validatorCount: number;
        networkFeeIndex: bigint;
        index: bigint;
        active: boolean;
        balance: bigint;
      },
    ) {
      const data = viewsIface.encodeFunctionData("getEffectiveBalance", [
        owner,
        ops,
        [
          cluster.validatorCount,
          cluster.networkFeeIndex,
          cluster.index,
          cluster.active,
          cluster.balance,
        ],
      ]);
      try {
        const raw = await provider.call({ to: VIEWS, data });
        return Number(BigInt(raw));
      } catch {
        return null;
      }
    },
  };

  // VERSION_SSV = 0, VERSION_ETH = 1
  const stillSsvVc2: any[] = [];
  const ethAlready: any[] = [];
  const callErrors: any[] = [];

  // Cap on-chain checks
  const MAX_CHECK = Number(process.env.MAX_CHECK || "200");
  const sample = candidates.slice(0, MAX_CHECK);

  for (const c of sample) {
    try {
      const at = await views.assetType(c.owner, c.ops);
      if (at === 0) {
        // SSV — need live cluster struct for EB; use event-approx vc only
        stillSsvVc2.push({
          owner: c.owner,
          operatorIds: c.ops.map(String),
          lastEventVc: c.vc,
          lastBlock: c.lastBlock,
          assetType: "SSV",
        });
      } else if (at === 1) {
        ethAlready.push({ owner: c.owner, ops: c.ops.map(String), at });
      }
    } catch (e: any) {
      callErrors.push({
        owner: c.owner,
        ops: c.ops.map(String),
        err: String(e?.message || e).slice(0, 120),
      });
    }
  }

  const report = {
    fetchedAt: new Date().toISOString(),
    proxy: PROXY,
    views: VIEWS,
    fromBlock: FROM,
    logs: {
      migrate: migrateLogs.length,
      migrateDecodeOk,
      validatorAdded: addedLogs.length,
      validatorAddedDecodeOk: addOk,
      validatorRemoved: removedLogs.length,
      validatorRemovedDecodeOk: remOk,
    },
    migratedUniqueClusters: migrated.size,
    latestClusterKeysFromEvents: latest.size,
    candidatesNotMigratedVcGte2: candidates.length,
    checkedOnChain: sample.length,
    stillSsvWithEventVcGte2: stillSsvVc2.length,
    stillSsvSample: stillSsvVc2.slice(0, 30),
    ethWhenExpectedSsv: ethAlready.length,
    callErrors: callErrors.slice(0, 10),
    interpretation: {
      partial_precondition:
        "PARTIAL residual needs VERSION_SSV cluster with validatorCount>=2 (or sticky EB over remaining after partial remove).",
      if_stillSsvWithEventVcGte2_gt_0:
        "Live population supports operational residual realism.",
      if_zero:
        "No confirmed SSV multi-validator clusters in scanned post-upgrade event window — residual may be lab-only / pre-upgrade legacy not touched by post-upgrade events. Does not kill code path.",
    },
  };

  const outDir = join(
    dirname(fileURLToPath(import.meta.url)),
    "../../../docs/audit/freeze/top10-evidence",
  );
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "sec-ssv-05-partial-population.json");
  writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    outPath,
    migrate: migrateLogs.length,
    candidatesVc2: candidates.length,
    stillSsvVc2: stillSsvVc2.length,
    sampleOwners: stillSsvVc2.slice(0, 5).map((x) => x.owner),
  }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
