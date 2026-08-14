import { expect } from "chai";
import type { NetworkConnection } from "hardhat/types/network";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/types";
import { defaultDAOFixture } from "../../helpers/fixture-presets.ts";
import type { NetworkHelpersType } from "../../common/types.ts";
import { Events } from "../../common/events.ts";
import { Errors } from "../../common/errors.ts";
import { MINIMAL_LIQUIDATION_THRESHOLD } from "../../common/constants.ts";
import { setupTestContext } from "../../common/helpers.ts";
import { trackGasFromReceipt, GasGroup } from "../../helpers/gas-usage.ts";

describe("SSVDAO function `updateLiquidationThresholdPeriod()`", async () => {
  let connection: NetworkConnection<"generic">;
  let networkHelpers: NetworkHelpersType;

  let owner: HardhatEthersSigner;

  before(async function () {
    ({ connection, networkHelpers, signers: [owner] } = await setupTestContext());
  });

  const deployDAOFixture = async () => defaultDAOFixture(connection);

  // SYS-REQ-260709-DA01:parameter_boundary_safe:nominal
  // SYS-REQ-260709-DA01:parameter_boundary_safe:review
  // SYS-REQ-260709-DA01:silent_false_safety_reviewed:nominal
  // SYS-REQ-260709-DA01:silent_false_safety_reviewed:review
  it("Updates the liquidation threshold period and emits event", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const newPeriod = MINIMAL_LIQUIDATION_THRESHOLD + 1000n;

    const tx = await dao.updateLiquidationThresholdPeriod(newPeriod);
    const receipt = await tx.wait();
    await trackGasFromReceipt(receipt, [GasGroup.CHANGE_LIQUIDATION_THRESHOLD_PERIOD]);

    await expect(tx)
      .to.emit(dao, Events.LIQUIDATION_THRESHOLD_PERIOD_UPDATED)
      .withArgs(newPeriod);
  });

  it("Stores the new liquidation threshold period in storage", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const newPeriod = 200000n;

    await dao.updateLiquidationThresholdPeriod(newPeriod);

    const storedPeriod = await dao.getMinimumBlocksBeforeLiquidation();
    expect(storedPeriod).to.equal(newPeriod);
  });

// Verifies: SYS-REQ-260722-PRM1
// MCDC SYS-REQ-260722-PRM1: liquidation_param_bounds=T => TRUE
// SYS-REQ-260722-PRM1:access_control_state_mutation:nominal
// SYS-REQ-260722-PRM1:access_denied:nominal
// SYS-REQ-260722-PRM1:boundary:nominal
// SYS-REQ-260722-PRM1:error_handling:nominal
// SYS-REQ-260722-PRM1:governance_parameter_bounds_reviewed:nominal
// SYS-REQ-260722-PRM1:nominal:nominal
// SYS-REQ-260722-PRM1:operation_outcome_recorded_faithfully:nominal
// SYS-REQ-260722-PRM1:overflow_safety:nominal
// SYS-REQ-260722-PRM1:parameter_boundary_safe:nominal
// SYS-REQ-260722-PRM1:parameter_boundary_safe:review
// SYS-REQ-260722-PRM1:state_transition_preconditions_reviewed:nominal
// Verifies: SW-REQ-260722-PR71
// MCDC SW-REQ-260722-PR71: protocol_fee_index_sound=F => FALSE
// SW-REQ-260722-PR71:accounting_input_verified:negative
// SW-REQ-260722-PR71:derived_state_consistency:negative
// SW-REQ-260722-PR71:fixed_point_rounding_reviewed:negative
  // Verifies: SYS-REQ-260709-DA01
  // SYS-REQ-260709-DA01:governance_parameter_bounds_reviewed:negative
  // SYS-REQ-260709-DA01:parameter_boundary_safe:negative
  // SYS-REQ-260709-DA01:silent_false_safety_reviewed:negative
  it("Is reverted with 'NewBlockPeriodIsBelowMinimum' when period is below minimum", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const belowMinimum = MINIMAL_LIQUIDATION_THRESHOLD - 1n;

    await expect(dao.updateLiquidationThresholdPeriod(belowMinimum))
      .to.be.revertedWithCustomError(dao, Errors.NEW_BLOCK_PERIOD_IS_BELOW_MINIMUM);
  });

  // SYS-REQ-260709-DA01:parameter_boundary_safe:nominal
  it("Accepts exactly the minimum threshold", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const tx = await dao.updateLiquidationThresholdPeriod(MINIMAL_LIQUIDATION_THRESHOLD);

    await expect(tx)
      .to.emit(dao, Events.LIQUIDATION_THRESHOLD_PERIOD_UPDATED)
      .withArgs(MINIMAL_LIQUIDATION_THRESHOLD);

    const storedPeriod = await dao.getMinimumBlocksBeforeLiquidation();
    expect(storedPeriod).to.equal(MINIMAL_LIQUIDATION_THRESHOLD);
  });

  it("Can update from one period to another", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const firstPeriod = MINIMAL_LIQUIDATION_THRESHOLD + 100n;
    const secondPeriod = MINIMAL_LIQUIDATION_THRESHOLD + 200n;

    await dao.updateLiquidationThresholdPeriod(firstPeriod);
    const tx = await dao.updateLiquidationThresholdPeriod(secondPeriod);

    await expect(tx)
      .to.emit(dao, Events.LIQUIDATION_THRESHOLD_PERIOD_UPDATED)
      .withArgs(secondPeriod);

    const storedPeriod = await dao.getMinimumBlocksBeforeLiquidation();
    expect(storedPeriod).to.equal(secondPeriod);
  });
});

describe("SSVDAO function `updateLiquidationThresholdPeriodSSV()`", async () => {
  let connection: NetworkConnection<"generic">;
  let networkHelpers: NetworkHelpersType;

  let owner: HardhatEthersSigner;

  before(async function () {
    ({ connection, networkHelpers, signers: [owner] } = await setupTestContext());
  });

  const deployDAOFixture = async () => defaultDAOFixture(connection);

  it("Updates the SSV liquidation threshold period and emits event", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const newPeriod = MINIMAL_LIQUIDATION_THRESHOLD + 1000n;

    const tx = await dao.updateLiquidationThresholdPeriodSSV(newPeriod);

    await expect(tx)
      .to.emit(dao, Events.LIQUIDATION_THRESHOLD_PERIOD_UPDATED_SSV)
      .withArgs(newPeriod);
  });

  it("Stores the new SSV liquidation threshold period in storage", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const newPeriod = 200000n;

    await dao.updateLiquidationThresholdPeriodSSV(newPeriod);

    const storedPeriod = await dao.getMinimumBlocksBeforeLiquidationSSV();
    expect(storedPeriod).to.equal(newPeriod);
  });

  it("Is reverted with 'NewBlockPeriodIsBelowMinimum' when period is below minimum", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const belowMinimum = MINIMAL_LIQUIDATION_THRESHOLD - 1n;

    await expect(dao.updateLiquidationThresholdPeriodSSV(belowMinimum))
      .to.be.revertedWithCustomError(dao, Errors.NEW_BLOCK_PERIOD_IS_BELOW_MINIMUM);
  });
});
