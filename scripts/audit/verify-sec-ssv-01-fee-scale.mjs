#!/usr/bin/env node
/**
 * Structural tripwire for SEC-SSV-01 (upgrade fee declaration scale).
 * Parses shipped source (not re-implemented fee logic) and asserts:
 *  1. SSV pack scale != ETH pack scale (scale mismatch is the bug root)
 *  2. executeOperatorFee still uses approvalBeginTime <= UPGRADE_TIMESTAMP guard only
 *  3. FeeExceedsIncreaseLimit is checked on declare, not on execute
 *
 * Run: node scripts/audit/verify-sec-ssv-01-fee-scale.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function mustMatch(src, re, label) {
  const m = src.match(re);
  if (!m) {
    console.error(`FAIL: ${label} not found`);
    process.exit(1);
  }
  return m;
}

const core = read("contracts/libraries/SSVCoreTypes.sol");
const ops = read("contracts/modules/SSVOperators.sol");

const ssv = Number(
  mustMatch(core, /uint256 constant DEDUCTED_DIGITS = ([0-9_]+)/, "DEDUCTED_DIGITS")[1].replace(/_/g, "")
);
const eth = Number(
  mustMatch(core, /uint256 constant ETH_DEDUCTED_DIGITS = ([0-9_]+)/, "ETH_DEDUCTED_DIGITS")[1].replace(/_/g, "")
);

if (!(ssv > eth) || ssv / eth !== 100) {
  console.error(`FAIL: expected SSV scale ${ssv} / ETH scale ${eth} == 100, got ${ssv / eth}`);
  process.exit(1);
}

// Guard only compares approvalBeginTime to UPGRADE_TIMESTAMP
mustMatch(
  ops,
  /if \(feeChangeRequest\.approvalBeginTime <= UPGRADE_TIMESTAMP\)/,
  "legacy beginTime guard"
);

// Increase limit only on declare path
const declareSlice = ops.slice(ops.indexOf("function declareOperatorFee"), ops.indexOf("function executeOperatorFee"));
const executeSlice = ops.slice(ops.indexOf("function executeOperatorFee"), ops.indexOf("function cancelDeclaredOperatorFee"));

if (!declareSlice.includes("FeeExceedsIncreaseLimit")) {
  console.error("FAIL: declareOperatorFee missing FeeExceedsIncreaseLimit");
  process.exit(1);
}
if (executeSlice.includes("FeeExceedsIncreaseLimit")) {
  console.error("FAIL: unexpected FeeExceedsIncreaseLimit on execute (test assumption changed)");
  process.exit(1);
}

// Same raw packed word: SSV unpack is 100x ETH unpack — documents scale reinterpretation
const raw = 1_000n;
const asSsv = raw * BigInt(ssv);
const asEth = raw * BigInt(eth);
if (asSsv / asEth !== 100n) {
  console.error("FAIL: unpack ratio invariant");
  process.exit(1);
}

console.log("PASS SEC-SSV-01 structural tripwire");
console.log(`  DEDUCTED_DIGITS=${ssv} ETH_DEDUCTED_DIGITS=${eth} ratio=${ssv / eth}`);
console.log("  executeOperatorFee: beginTime<=UPGRADE_TIMESTAMP only; no FeeExceedsIncreaseLimit on execute");
console.log(`  raw=${raw} unpackSSV=${asSsv} unpackETH=${asEth}`);
