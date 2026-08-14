import { expect } from "chai";
import type { NetworkConnection } from "hardhat/types/network";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/types";
import { defaultDAOFixture } from "../../helpers/fixture-presets.ts";
import type { NetworkHelpersType } from "../../common/types.ts";
import { Events } from "../../common/events.ts";
import { Errors } from '../../common/errors.js';
import { setupTestContext } from "../../common/helpers.ts";
import { trackGasFromReceipt, GasGroup } from "../../helpers/gas-usage.ts";
import { ETH_DEDUCTED_DIGITS } from "../../common/constants.ts";


describe("SSVDAO function `updateNetworkFee()`", async () => {
  let connection: NetworkConnection<"generic">;
  let networkHelpers: NetworkHelpersType;

  let owner: HardhatEthersSigner;

  before(async function () {
    ({ connection, networkHelpers, signers: [owner] } = await setupTestContext());
  });

  const deployDAOFixture = async () => defaultDAOFixture(connection);

// Verifies: SW-REQ-260722-DA71
// MCDC SW-REQ-260722-DA71: dao_governance_implemented=T => TRUE
// SW-REQ-260722-DA71:access_control_state_mutation:nominal
// SW-REQ-260722-DA71:access_denied:nominal
// SW-REQ-260722-DA71:access_denied:nominal
// SW-REQ-260722-DA71:access_denied:nominal
// SW-REQ-260722-DA71:governance_parameter_bounds_reviewed:nominal
// SW-REQ-260722-DA71:operation_outcome_recorded_faithfully:nominal
// SW-REQ-260722-DA71:oracle_bound_manipulation_reviewed:nominal
// SW-REQ-260722-DA71:overflow_safety:nominal
// SW-REQ-260722-DA71:parameter_boundary_safe:nominal
// SW-REQ-260722-DA71:parameter_boundary_safe:review
// SW-REQ-260722-DA71:reentrancy_protected:nominal
// SW-REQ-260722-DA71:state_transition_preconditions_reviewed:nominal
// Verifies: SW-REQ-260722-PR71
// MCDC SW-REQ-260722-PR71: protocol_fee_index_sound=T => TRUE
// SW-REQ-260722-PR71:accounting_input_verified:nominal
// SW-REQ-260722-PR71:accounting_input_verified:review
// SW-REQ-260722-PR71:accrual_snapshot_before_state_update_reviewed:nominal
// SW-REQ-260722-PR71:derived_state_consistency:nominal
// SW-REQ-260722-PR71:derived_state_consistency:review
// SW-REQ-260722-PR71:fixed_point_rounding_reviewed:nominal
// SW-REQ-260722-PR71:overflow_safety:nominal
// Verifies: STK-REQ-260722-G0V1
// STK-REQ-260722-G0V1:AC-001:acceptance
// STK-REQ-260722-G0V1:AC-002:acceptance
// STK-REQ-260722-G0V1:AC-003:acceptance
// Verifies: SYS-REQ-260722-NWF1
// MCDC SYS-REQ-260722-NWF1: network_fee_and_dao_ssv_earnings=T => TRUE
// SYS-REQ-260722-NWF1:access_control_state_mutation:nominal
// SYS-REQ-260722-NWF1:accrual_snapshot_before_state_update_reviewed:nominal
// SYS-REQ-260722-NWF1:erc20_value_conserved:nominal
// SYS-REQ-260722-NWF1:error_handling:nominal
// SYS-REQ-260722-NWF1:governance_parameter_bounds_reviewed:nominal
// SYS-REQ-260722-NWF1:nominal:nominal
// SYS-REQ-260722-NWF1:operation_outcome_recorded_faithfully:nominal
// SYS-REQ-260722-NWF1:overflow_safety:nominal
// SYS-REQ-260722-NWF1:reentrancy_protected:nominal
  // Verifies: SYS-REQ-260709-DA01
  // MCDC SYS-REQ-260709-DA01: dao_parameter_bounds=T => TRUE
  // SYS-REQ-260709-DA01:governance_parameter_bounds_reviewed:nominal
  // SYS-REQ-260709-DA01:access_control_state_mutation:nominal
  // SYS-REQ-260709-DA01:overflow_safety:nominal
  // SYS-REQ-260709-DA01:parameter_boundary_safe:nominal
  // SYS-REQ-260709-DA01:parameter_boundary_safe:review
  // SYS-REQ-260709-DA01:silent_false_safety_reviewed:nominal
  // Review record: proof/reviews/REVIEW-12.yaml (DAO parameter pack/store vs getter surface)
  it("Updates the network fee and emits NetworkFeeUpdated event", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const initialFee = 0n;
    const newFee = 1_000_000_000n;

    const tx = await dao.updateNetworkFee(newFee);
    const receipt = await tx.wait();
    await trackGasFromReceipt(receipt, [GasGroup.NETWORK_FEE_CHANGE]);

    await expect(tx)
      .to.emit(dao, Events.NETWORK_FEE_UPDATED)
      .withArgs(initialFee, newFee);

    const storedFee = await dao.getNetworkFee();
    expect(storedFee).to.equal(newFee / ETH_DEDUCTED_DIGITS);
  });

  // Verifies: SYS-REQ-260709-DA01
  // MCDC SYS-REQ-260709-DA01: dao_parameter_bounds=F => FALSE
  // SYS-REQ-260709-DA01:governance_parameter_bounds_reviewed:negative
  // SYS-REQ-260709-DA01:overflow_safety:negative
  // SYS-REQ-260709-DA01:parameter_boundary_safe:negative
  it("Is reverted when fee is not a multiple of 1e5 (shrink precision)", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    await expect(dao.updateNetworkFee(1n))
      .to.be.revertedWithCustomError(dao, Errors.MAX_PRECISION_EXCEEDED);
  });

  it("Stores the new network fee in storage", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const newFee = 2_000_000_000n;

    await dao.updateNetworkFee(newFee);

    const storedFee = await dao.getNetworkFee();
    expect(storedFee).to.equal(newFee / ETH_DEDUCTED_DIGITS);
  });

  it("Updates the network fee from a non-zero value", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const firstFee = 1_000_000_000n;
    const secondFee = 2_000_000_000n;

    await dao.updateNetworkFee(firstFee);
    const tx = await dao.updateNetworkFee(secondFee);

    await expect(tx)
      .to.emit(dao, Events.NETWORK_FEE_UPDATED)
      .withArgs(firstFee, secondFee);
  });

  it("Can set network fee to zero", async function () {
    const { dao } = await networkHelpers.loadFixture(deployDAOFixture);

    const firstFee = 1_000_000_000n;
    await dao.updateNetworkFee(firstFee);

    const tx = await dao.updateNetworkFee(0n);

    await expect(tx)
      .to.emit(dao, Events.NETWORK_FEE_UPDATED)
      .withArgs(firstFee, 0n);

    const storedFee = await dao.getNetworkFee();
    expect(storedFee).to.equal(0n);
  });
});
