#!/usr/bin/env node
/**
 * Structural tripwire for SEC-SSV-03 (empty-cluster EB reset → fee undercharge).
 * Asserts production source still implements the residual SSV-4 path.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (r) => fs.readFileSync(path.join(root, r), "utf8");

const validators = read("contracts/modules/SSVValidators.sol");
const clusterLib = read("contracts/libraries/ClusterLib.sol");

function need(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
}

// Empty cluster clears explicit EB
need(validators.includes("ebSnapshot.vUnits = 0"), "empty-cluster must zero vUnits");

// Re-register only extends EB when already explicit
need(
  /if \(ebSnapshot\.vUnits > 0\)[\s\S]*?ebSnapshot\.vUnits \+= uint64\(validatorsLength\) \* BPS_DENOMINATOR/.test(
    validators
  ),
  "re-register must only bump vUnits when already > 0"
);

// Implicit path
need(
  clusterLib.includes("return uint64(validatorCount) * BPS_DENOMINATOR"),
  "getVUnits must fall back to implicit baseline"
);

// Fee settlement uses getVUnits
need(clusterLib.includes("getVUnits(clusterId, cluster.validatorCount)"), "updateBalanceWithEB uses getVUnits");

console.log("PASS SEC-SSV-03 structural tripwire (empty EB reset path still present)");
