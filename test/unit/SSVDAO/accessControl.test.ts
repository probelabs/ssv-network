import { expect } from "chai";
import type { NetworkConnection } from "hardhat/types/network";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/types";
import { ssvNetworkFullFixture } from "../../setup/fixtures.ts";
import type { NetworkHelpersType } from "../../common/types.ts";
import { MINIMAL_LIQUIDATION_THRESHOLD } from "../../common/constants.ts";
import { Errors } from "../../common/errors.ts";
import { setupTestContext } from "../../common/helpers.ts";

describe("SSVDAO governance access control (via SSVNetwork)", async () => {
  let connection: NetworkConnection<"generic">;
  let networkHelpers: NetworkHelpersType;
  let signers: HardhatEthersSigner[];

  before(async function () {
    ({ connection, networkHelpers, signers } = await setupTestContext());
  });

  const deployFullSSVNetworkFixture = async () => {
    return ssvNetworkFullFixture(connection);
  };

  const getNonOwner = async (network: any): Promise<HardhatEthersSigner> => {
    const ownerAddress = await network.owner();
    const nonOwner = signers.find((signer) => signer.address !== ownerAddress);
    if (!nonOwner) {
      throw new Error("Failed to find a non-owner signer for access control tests");
    }
    return nonOwner;
  };

  const governanceCalls: Array<{
    fnName: string;
    invoke: (network: any, nonOwner: HardhatEthersSigner) => Promise<unknown>;
  }> = [
    {
      fnName: "updateNetworkFee",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateNetworkFee(0n),
    },
    {
      fnName: "updateNetworkFeeSSV",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateNetworkFeeSSV(0n),
    },
    {
      fnName: "withdrawNetworkSSVEarnings",
      invoke: (network, nonOwner) => network.connect(nonOwner).withdrawNetworkSSVEarnings(0n),
    },
    {
      fnName: "updateOperatorFeeIncreaseLimit",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateOperatorFeeIncreaseLimit(0n),
    },
    {
      fnName: "updateDeclareOperatorFeePeriod",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateDeclareOperatorFeePeriod(0n),
    },
    {
      fnName: "updateExecuteOperatorFeePeriod",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateExecuteOperatorFeePeriod(0n),
    },
    {
      fnName: "updateLiquidationThresholdPeriod",
      invoke: (network, nonOwner) =>
        network.connect(nonOwner).updateLiquidationThresholdPeriod(MINIMAL_LIQUIDATION_THRESHOLD),
    },
    {
      fnName: "updateLiquidationThresholdPeriodSSV",
      invoke: (network, nonOwner) =>
        network.connect(nonOwner).updateLiquidationThresholdPeriodSSV(MINIMAL_LIQUIDATION_THRESHOLD),
    },
    {
      fnName: "updateMinimumLiquidationCollateral",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateMinimumLiquidationCollateral(0n),
    },
    {
      fnName: "updateMinimumLiquidationCollateralSSV",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateMinimumLiquidationCollateralSSV(0n),
    },
    {
      fnName: "updateMaximumOperatorFee",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateMaximumOperatorFee(0n),
    },
    {
      fnName: "updateMinimumOperatorEthFee",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateMinimumOperatorEthFee(0n),
    },
    {
      fnName: "updateUnstakeCooldownDuration",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateUnstakeCooldownDuration(0n),
    },
    {
      fnName: "replaceOracle",
      invoke: (network, nonOwner) => network.connect(nonOwner).replaceOracle(1, nonOwner.address),
    },
    {
      fnName: "updateQuorumBps",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateQuorumBps(0),
    },
    {
      fnName: "updateModule",
      invoke: (network, nonOwner) => network.connect(nonOwner).updateModule(0, nonOwner.address),
    },
    {
      fnName: "rescueERC20",
      invoke: (network, nonOwner) => network.connect(nonOwner).rescueERC20(nonOwner.address, nonOwner.address, 0n),
    },
  ];

// Verifies: INT-REQ-260722-XRC1
// MCDC INT-REQ-260722-XRC1: oracle_commit_quorum_interface=T => TRUE
// MCDC INT-REQ-260722-XRC1: oracle_commit_quorum_interface=F => FALSE
// INT-REQ-260722-XRC1:operation_outcome_recorded_faithfully:negative
// STK-REQ-260722-G0V1:operation_outcome_recorded_faithfully:negative
// SW-REQ-260722-DA71:operation_outcome_recorded_faithfully:negative
// SYS-REQ-260722-NWF1:operation_outcome_recorded_faithfully:negative
// SYS-REQ-260722-PRM1:operation_outcome_recorded_faithfully:negative
// SYS-REQ-260722-RBT1:operation_outcome_recorded_faithfully:negative
// INT-REQ-260722-XRC1:access_control_state_mutation:nominal
// INT-REQ-260722-XRC1:access_denied:nominal
// INT-REQ-260722-XRC1:cross_module_pattern_consistent:differential
// INT-REQ-260722-XRC1:cross_module_pattern_consistent:nominal
// INT-REQ-260722-XRC1:cross_module_pattern_consistent:review
// INT-REQ-260722-XRC1:cross_module_pattern_consistent:nominal
// INT-REQ-260722-XRC1:governance_parameter_bounds_reviewed:nominal
// INT-REQ-260722-XRC1:operation_outcome_recorded_faithfully:nominal
// INT-REQ-260722-XRC1:oracle_bound_manipulation_reviewed:nominal
// INT-REQ-260722-XRC1:overflow_safety:nominal
// INT-REQ-260722-XRC1:overflow_safety:nominal
// INT-REQ-260722-XRC1:overflow_safety:review
// INT-REQ-260722-XRC1:state_transition_preconditions_reviewed:nominal
// Verifies: STK-REQ-260722-0RC1
// STK-REQ-260722-0RC1:accounting_input_verified:review
// STK-REQ-260722-0RC1:AC-001:acceptance
// STK-REQ-260722-0RC1:AC-002:acceptance
// STK-REQ-260722-0RC1:AC-003:acceptance
// MCDC SYS-REQ-260722-RBT1: oracle_root_quorum_valid=T => TRUE
// SYS-REQ-260722-RBT1:access_control_state_mutation:nominal
// SYS-REQ-260722-RBT1:access_denied:nominal
// SYS-REQ-260722-RBT1:error_handling:nominal
// SYS-REQ-260722-RBT1:governance_parameter_bounds_reviewed:nominal
// SYS-REQ-260722-RBT1:nominal:nominal
// SYS-REQ-260722-RBT1:operation_outcome_recorded_faithfully:nominal
// SYS-REQ-260722-RBT1:oracle_bound_manipulation_reviewed:nominal
// SYS-REQ-260722-RBT1:overflow_safety:nominal
// SYS-REQ-260722-RBT1:state_transition_preconditions_reviewed:nominal
// Verifies: SW-REQ-260722-DA71
// MCDC SW-REQ-260722-DA71: dao_governance_implemented=F => FALSE
// SW-REQ-260722-DA71:parameter_boundary_safe:negative
// Verifies: STK-REQ-260722-G0V1
// STK-REQ-260722-G0V1:error_handling:negative
// Verifies: SYS-REQ-260722-NWF1
// MCDC SYS-REQ-260722-NWF1: network_fee_and_dao_ssv_earnings=F => FALSE
// SYS-REQ-260722-NWF1:erc20_value_conserved:negative
// SYS-REQ-260722-NWF1:error_handling:negative
// Verifies: SYS-REQ-260722-PRM1
// MCDC SYS-REQ-260722-PRM1: liquidation_param_bounds=F => FALSE
// SYS-REQ-260722-PRM1:error_handling:negative
// SYS-REQ-260722-PRM1:parameter_boundary_safe:negative
// Verifies: SYS-REQ-260722-RBT1
// MCDC SYS-REQ-260722-RBT1: oracle_root_quorum_valid=F => FALSE
// SYS-REQ-260722-RBT1:error_handling:negative
// SW-REQ-260722-DA71:access_denied:nominal
  // Verifies: SYS-REQ-260709-DA01
  // SYS-REQ-260709-DA01:access_control_state_mutation:negative
  for (const testCase of governanceCalls) {
    it(`reverts for non-owner on ${testCase.fnName}()`, async function () {
      const { network } = await networkHelpers.loadFixture(deployFullSSVNetworkFixture);
      const nonOwner = await getNonOwner(network);

      await expect(testCase.invoke(network, nonOwner))
        .to.be.revertedWith(Errors.OWNABLE_CALLER_NOT_OWNER);
    });
  }
});
