/**
 * SEC-SSV-01 integration tests
 *
 * Pre-upgrade OperatorFeeChangeRequest can execute as ETH fee when
 * approvalBeginTime > UPGRADE_TIMESTAMP (incomplete legacy guard).
 * Also: execute skips FeeExceedsIncreaseLimit that declare enforces.
 */
// Reproduces: SEC-SSV-01
import { expect } from "chai";
import type { NetworkConnection } from "hardhat/types/network";
import { ssvOperatorsHarnessFixture } from "../../setup/fixtures.ts";
import type { NetworkHelpersType } from "../../common/types.ts";
import { makeOperatorKey, setupTestContext } from "../../common/helpers.ts";
import {
  DECLARE_OPERATOR_FEE_PERIOD,
  ETH_DEDUCTED_DIGITS,
  EXECUTE_OPERATOR_FEE_PERIOD,
  MAXIMUM_OPERATORS_FEE,
  MINIMAL_OPERATOR_ETH_FEE,
  OPERATOR_MAX_FEE_INCREASE,
  DEDUCTED_DIGITS,
  BPS_DENOMINATOR,
} from "../../common/constants.ts";
import { Errors } from "../../common/errors.ts";
import { Events } from "../../common/events.ts";

describe("SEC-SSV-01: upgrade fee-declaration guard gap", async () => {
  let connection: NetworkConnection<"generic">;
  let networkHelpers: NetworkHelpersType;

  before(async function () {
    ({ connection, networkHelpers } = await setupTestContext());
  });

  async function deployWithUpgradeTimestamp(upgradeTimestamp: bigint) {
    return ssvOperatorsHarnessFixture(
      connection,
      MAXIMUM_OPERATORS_FEE,
      DECLARE_OPERATOR_FEE_PERIOD,
      EXECUTE_OPERATOR_FEE_PERIOD,
      OPERATOR_MAX_FEE_INCREASE,
      upgradeTimestamp
    );
  }

  async function ensureInWindow(beginTime: bigint, endTime: bigint) {
    const ts = BigInt((await connection.ethers.provider.getBlock("latest"))!.timestamp);
    if (ts < beginTime) {
      await networkHelpers.time.increase(beginTime - ts + 1n);
    } else if (ts > endTime) {
      throw new Error(`test window expired: now=${ts} end=${endTime}`);
    }
  }

  it("Rejects fee request with approvalBeginTime <= UPGRADE_TIMESTAMP (guard works for past begin)", async function () {
    const now = BigInt((await connection.ethers.provider.getBlock("latest"))!.timestamp);
    const upgradeTimestamp = now + 1_000n;
    const { operators } = await deployWithUpgradeTimestamp(upgradeTimestamp);

    await operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false);

    const legacyBegin = upgradeTimestamp - 500n;
    const legacyEnd = upgradeTimestamp + EXECUTE_OPERATOR_FEE_PERIOD;
    const feeRaw = (MINIMAL_OPERATOR_ETH_FEE * 2n) / ETH_DEDUCTED_DIGITS;

    await operators.mockSetOperatorFeeChangeRequest(1, feeRaw, legacyBegin, legacyEnd);
    await ensureInWindow(legacyBegin, legacyEnd);

    await expect(operators.executeOperatorFee(1)).to.be.revertedWithCustomError(
      operators,
      Errors.LEGACY_OPERATOR_FEE_DECLARATION_INVALID
    );
  });

  it("SEC-SSV-01: executes in-flight pre-upgrade fee when beginTime > UPGRADE_TIMESTAMP (guard miss)", async function () {
    const now = BigInt((await connection.ethers.provider.getBlock("latest"))!.timestamp);
    // Cutover in the past; in-flight declaration has begin after cutover.
    const upgradeTimestamp = now - 100_000n;
    const { operators } = await deployWithUpgradeTimestamp(upgradeTimestamp);

    await operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false);
    const ethFeeBefore = (await operators.getOperator(1)).ethFee;

    // Distinct raw fee within absolute ETH min/max (3× min — clearly different from registered fee)
    const targetWei = MINIMAL_OPERATOR_ETH_FEE * 3n;
    expect(targetWei).to.be.lte(MAXIMUM_OPERATORS_FEE);
    const feeRaw = targetWei / ETH_DEDUCTED_DIGITS;
    expect(feeRaw).to.not.equal(ethFeeBefore);

    // SSV-scale interpretation of the same raw is 100× larger than ETH unpack
    expect((feeRaw * DEDUCTED_DIGITS) / (feeRaw * ETH_DEDUCTED_DIGITS)).to.equal(100n);

    const beginTime = upgradeTimestamp + 1n; // > UPGRADE_TIMESTAMP → passes legacy guard
    const endTime = beginTime + EXECUTE_OPERATOR_FEE_PERIOD;
    await operators.mockSetOperatorFeeChangeRequest(1, feeRaw, beginTime, endTime);

    // Land inside [begin, end]
    const ts = BigInt((await connection.ethers.provider.getBlock("latest"))!.timestamp);
    if (ts > endTime) {
      // rebuild window around now (still begin > upgradeTimestamp)
      const begin2 = ts - 10n;
      expect(begin2).to.be.gt(upgradeTimestamp);
      await operators.mockSetOperatorFeeChangeRequest(
        1,
        feeRaw,
        begin2,
        ts + EXECUTE_OPERATOR_FEE_PERIOD
      );
    } else if (ts < beginTime) {
      await networkHelpers.time.increase(beginTime - ts + 1n);
    }

    await expect(operators.executeOperatorFee(1)).to.emit(operators, Events.OPERATOR_FEE_EXECUTED);

    const opAfter = await operators.getOperator(1);
    expect(opAfter.ethFee).to.equal(feeRaw);
    expect(opAfter.ethFee).to.not.equal(ethFeeBefore);

    const request = await operators.getOperatorFeeChangeRequest(1);
    expect(request.approvalBeginTime).to.equal(0n);
  });

  it("SEC-SSV-01: execute bypasses FeeExceedsIncreaseLimit that declare enforces", async function () {
    const now = BigInt((await connection.ethers.provider.getBlock("latest"))!.timestamp);
    const upgradeTimestamp = now - 50_000n;
    const { operators } = await deployWithUpgradeTimestamp(upgradeTimestamp);

    await operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false);

    // increase=10000 BPS → max 2× current via declare; 5× must fail declare
    const fiveX = MINIMAL_OPERATOR_ETH_FEE * 5n;
    expect(fiveX).to.be.lte(MAXIMUM_OPERATORS_FEE);

    await expect(operators.declareOperatorFee(1, fiveX)).to.be.revertedWithCustomError(
      operators,
      Errors.FEE_EXCEEDS_INCREASE_LIMIT
    );

    const feeRaw = fiveX / ETH_DEDUCTED_DIGITS;
    const ts = BigInt((await connection.ethers.provider.getBlock("latest"))!.timestamp);
    const beginTime = ts - 5n;
    expect(beginTime).to.be.gt(upgradeTimestamp);
    await operators.mockSetOperatorFeeChangeRequest(
      1,
      feeRaw,
      beginTime,
      ts + EXECUTE_OPERATOR_FEE_PERIOD
    );

    await expect(operators.executeOperatorFee(1)).to.emit(operators, Events.OPERATOR_FEE_EXECUTED);
    expect((await operators.getOperator(1)).ethFee).to.equal(feeRaw);

    const maxAllowedRaw =
      ((MINIMAL_OPERATOR_ETH_FEE / ETH_DEDUCTED_DIGITS) * (BPS_DENOMINATOR + OPERATOR_MAX_FEE_INCREASE)) /
      BPS_DENOMINATOR;
    expect(feeRaw).to.be.gt(maxAllowedRaw);
  });

  it("SEC-SSV-01 WORST CASE: min-registered operator executes absolute max fee (increase-limit bypass)", async function () {
    // Worst case for clusters: one execute jumps burn rate from governance min
    // to governance max (~43k× with current constants) without declare checks.
    const now = BigInt((await connection.ethers.provider.getBlock("latest"))!.timestamp);
    const upgradeTimestamp = now - 50_000n;
    const { operators } = await deployWithUpgradeTimestamp(upgradeTimestamp);

    await operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false);
    const minRaw = MINIMAL_OPERATOR_ETH_FEE / ETH_DEDUCTED_DIGITS;
    const maxRaw = MAXIMUM_OPERATORS_FEE / ETH_DEDUCTED_DIGITS;
    expect(maxRaw / minRaw).to.be.gt(1000n); // economic jump is extreme

    // declare would never allow min→max in one step under increase limit
    await expect(operators.declareOperatorFee(1, MAXIMUM_OPERATORS_FEE)).to.be.revertedWithCustomError(
      operators,
      Errors.FEE_EXCEEDS_INCREASE_LIMIT
    );

    const ts = BigInt((await connection.ethers.provider.getBlock("latest"))!.timestamp);
    await operators.mockSetOperatorFeeChangeRequest(
      1,
      maxRaw,
      ts - 5n,
      ts + EXECUTE_OPERATOR_FEE_PERIOD
    );

    await expect(operators.executeOperatorFee(1)).to.emit(operators, Events.OPERATOR_FEE_EXECUTED);
    expect((await operators.getOperator(1)).ethFee).to.equal(maxRaw);

    // Document burn-rate jump for severity write-ups
    const jumpX = maxRaw / minRaw;
    expect(jumpX).to.equal(MAXIMUM_OPERATORS_FEE / MINIMAL_OPERATOR_ETH_FEE);
  });
});
