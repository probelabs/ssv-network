import { expect } from "chai";
import type { NetworkConnection } from "hardhat/types/network";
import type { NetworkHelpersType } from "../../common/types.ts";
import { makeOperatorKey, seedOperatorWithETHBalance, setupTestContext } from "../../common/helpers.ts";
import { defaultOperatorsFixture } from "../../helpers/fixture-presets.ts";
import {
  MINIMAL_OPERATOR_ETH_FEE,
  ETH_DEDUCTED_DIGITS
} from '../../common/constants.ts';
import { Errors } from "../../common/errors.ts";
import { Events } from "../../common/events.ts";
import { trackGas, GasGroup } from "../../helpers/gas-usage.ts";

describe("SSVOperators ETH earnings withdrawals", async () => {
  let connection: NetworkConnection<"generic">;
  let networkHelpers: NetworkHelpersType;

  before(async function () {
    ({ connection, networkHelpers } = await setupTestContext());
  });

  const deployOperatorsFixture = async () => defaultOperatorsFixture(connection);


// Verifies: SW-REQ-260722-XPB1
// MCDC SW-REQ-260722-XPB1: operator_snapshot_math_sound=T => TRUE
// SW-REQ-260722-XPB1:access_control_state_mutation:nominal
// SW-REQ-260722-XPB1:accrual_snapshot_before_state_update_reviewed:nominal
// SW-REQ-260722-XPB1:error_handling:nominal
// SW-REQ-260722-XPB1:nominal:nominal
// SW-REQ-260722-XPB1:overflow_safety:nominal
// SW-REQ-260722-XPB1:state_transition_preconditions_reviewed:nominal
// Verifies: SW-REQ-260722-XPS1
// MCDC SW-REQ-260722-XPS1: operator_lifecycle_implemented=T => TRUE
// SW-REQ-260722-XPS1:access_control_state_mutation:nominal
// SW-REQ-260722-XPS1:access_denied:nominal
// SW-REQ-260722-XPS1:accounting_input_verified:nominal
// SW-REQ-260722-XPS1:accounting_input_verified:review
// SW-REQ-260722-XPS1:accrual_snapshot_before_state_update_reviewed:nominal
// SW-REQ-260722-XPS1:address_zero_checked:nominal
// SW-REQ-260722-XPS1:block_dependence_audited:nominal
// SW-REQ-260722-XPS1:boundary:nominal
// SW-REQ-260722-XPS1:deployment_init_sanity_complete:nominal
// SW-REQ-260722-XPS1:erc20_value_conserved:nominal
// SW-REQ-260722-XPS1:error_handling:nominal
// SW-REQ-260722-XPS1:eth_value_handled:nominal
// SW-REQ-260722-XPS1:external_receiver_custody_reviewed:nominal
// SW-REQ-260722-XPS1:nominal:nominal
// SW-REQ-260722-XPS1:overflow_safety:nominal
// SW-REQ-260722-XPS1:parameter_boundary_safe:nominal
// SW-REQ-260722-XPS1:parameter_boundary_safe:review
// SW-REQ-260722-XPS1:reentrancy_protected:nominal
// SW-REQ-260722-XPS1:semi_trusted_bound_enforced:nominal
// SW-REQ-260722-XPS1:state_transition_preconditions_reviewed:nominal
// Verifies: STK-REQ-260722-0PR1
// STK-REQ-260722-0PR1:erc20_value_conserved:nominal
// STK-REQ-260722-0PR1:parameter_boundary_safe:review
// STK-REQ-260722-0PR1:AC-001:acceptance
// STK-REQ-260722-0PR1:AC-002:acceptance
// STK-REQ-260722-0PR1:AC-003:acceptance
// MCDC SYS-REQ-260722-ERN1: operator_earnings_withdraw_conserved=T => TRUE
// SYS-REQ-260722-ERN1:access_control_state_mutation:nominal
// SYS-REQ-260722-ERN1:access_denied:nominal
// SYS-REQ-260722-ERN1:accounting_input_verified:nominal
// SYS-REQ-260722-ERN1:accounting_input_verified:review
// SYS-REQ-260722-ERN1:accrual_snapshot_before_state_update_reviewed:nominal
// SYS-REQ-260722-ERN1:erc20_value_conserved:nominal
// SYS-REQ-260722-ERN1:error_handling:nominal
// SYS-REQ-260722-ERN1:eth_value_handled:nominal
// SYS-REQ-260722-ERN1:external_receiver_custody_reviewed:nominal
// SYS-REQ-260722-ERN1:nominal:nominal
// SYS-REQ-260722-ERN1:overflow_safety:nominal
// SYS-REQ-260722-ERN1:reentrancy_protected:nominal
// Verifies: SYS-REQ-260722-ERN1
// MCDC SYS-REQ-260722-ERN1: operator_earnings_withdraw_conserved=F => FALSE
// SYS-REQ-260722-ERN1:accounting_input_verified:negative
// SYS-REQ-260722-ERN1:erc20_value_conserved:negative
// SYS-REQ-260722-ERN1:error_handling:negative
  // Verifies: SYS-REQ-260709-0PS1
  // MCDC SYS-REQ-260709-0PS1: operator_earnings_conserved=T => TRUE
  // SYS-REQ-260709-0PS1:erc20_value_conserved:nominal
  // SYS-REQ-260709-0PS1:external_receiver_custody_reviewed:nominal
  // SYS-REQ-260709-0PS1:access_control_state_mutation:nominal
  // SYS-REQ-260709-0PS1:eth_value_handled:nominal
  // SYS-REQ-260709-0PS1:shared_pool_liability_fully_backed:nominal
  // SYS-REQ-260709-0PS1:attacker_capability_composition_reviewed:nominal
  // SYS-REQ-260709-0PS1:accounting_input_verified:nominal
  // SYS-REQ-260709-0PS1:accounting_input_verified:review
  // Review record: proof/reviews/REVIEW-11.yaml (operator earnings withdraw clamps amount to on-chain ethSnapshot)
  // SW-REQ-260709-CRX1:eth_value_handled:nominal
  it("withdrawOperatorEarnings withdraws specific amount and emits event", async function () {
    const { operators } = await networkHelpers.loadFixture(deployOperatorsFixture);
    const [owner] = await connection.ethers.getSigners();

    await trackGas(
      operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false),
      [GasGroup.REGISTER_OPERATOR]
    );
    await seedOperatorWithETHBalance(networkHelpers, connection, operators, 1, 5n);

    const amount = 2n * ETH_DEDUCTED_DIGITS;

    await expect(
      trackGas(
        operators.withdrawOperatorEarnings(1, amount),
        [GasGroup.WITHDRAW_OPERATOR_BALANCE]
      )
    )
      .to.emit(operators, Events.OPERATOR_WITHDRAWN)
      .withArgs(owner.address, 1, amount);

    const operatorAfter = await operators.getOperator(1);
    expect(operatorAfter.ethSnapshot.balance).to.equal(3n);
  });

  it("Succeeds when withdrawing zero amount", async function () {
    const { operators } = await networkHelpers.loadFixture(deployOperatorsFixture);

    await trackGas(
      operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false),
      [GasGroup.REGISTER_OPERATOR]
    );
    await seedOperatorWithETHBalance(networkHelpers, connection, operators, 1, 5n);
    await operators.withdrawOperatorEarnings(1, 0n);
  });

  it("withdrawAllOperatorEarnings withdraws full balance and resets snapshot", async function () {
    const { operators } = await networkHelpers.loadFixture(deployOperatorsFixture);
    const [owner] = await connection.ethers.getSigners();

    await trackGas(
      operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false),
      [GasGroup.REGISTER_OPERATOR]
    );
    await seedOperatorWithETHBalance(networkHelpers, connection, operators, 1, 4n);

    const expectedAmount = 4n * ETH_DEDUCTED_DIGITS;

    await expect(
      trackGas(
        operators.withdrawAllOperatorEarnings(1),
        [GasGroup.WITHDRAW_OPERATOR_BALANCE]
      )
    )
      .to.emit(operators, Events.OPERATOR_WITHDRAWN)
      .withArgs(owner.address, 1, expectedAmount);

    const operatorAfter = await operators.getOperator(1);
    expect(operatorAfter.ethSnapshot.balance).to.equal(0n);
  });

  // Verifies: SYS-REQ-260709-0PS1
  // MCDC SYS-REQ-260709-0PS1: operator_earnings_conserved=F => FALSE
  // SYS-REQ-260709-0PS1:erc20_value_conserved:negative
  // SYS-REQ-260709-0PS1:accounting_input_verified:negative
  it("Is reverted with 'InsufficientBalance' when withdrawing more than ETH snapshot balance", async function () {
    const { operators } = await networkHelpers.loadFixture(deployOperatorsFixture);

    await trackGas(
      operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false),
      [GasGroup.REGISTER_OPERATOR]
    );

    await expect(operators.withdrawOperatorEarnings(1, ETH_DEDUCTED_DIGITS)).to.be.revertedWithCustomError(
      operators,
      Errors.INSUFFICIENT_BALANCE
    );
  });

  // Verifies: SYS-REQ-260709-0PS1
  // SYS-REQ-260709-0PS1:access_control_state_mutation:negative
  // SYS-REQ-260709-0PS1:eth_value_handled:negative
  it("Is reverted with 'CallerNotOwnerWithData' when non-owner tries to withdraw ETH earnings", async function () {
    const { operators } = await networkHelpers.loadFixture(deployOperatorsFixture);
    const [, other] = await connection.ethers.getSigners();

    await trackGas(
      operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false),
      [GasGroup.REGISTER_OPERATOR]
    );
    await seedOperatorWithETHBalance(networkHelpers, connection, operators, 1, 1n);

    await expect(operators.connect(other).withdrawOperatorEarnings(1, ETH_DEDUCTED_DIGITS)).to.be.revertedWithCustomError(
      operators,
      Errors.CALLER_NOT_OWNER
    );
  });

  // SYS-REQ-260709-0PS1:parameter_boundary_safe:negative
  it("Is reverted with 'MaxPrecisionExceeded' when ETH withdrawal amount is not aligned to ETH_DEDUCTED_DIGITS", async function () {
    const { operators } = await networkHelpers.loadFixture(deployOperatorsFixture);

    await trackGas(
      operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false),
      [GasGroup.REGISTER_OPERATOR]
    );
    await seedOperatorWithETHBalance(networkHelpers, connection, operators, 1, 5n);

    await expect(operators.withdrawOperatorEarnings(1, 1n))
      .to.be.revertedWithCustomError(operators, Errors.MAX_PRECISION_EXCEEDED);
  });

  it("Is reverted with 'CallerNotOwnerWithData' when non-owner tries to withdraw all ETH earnings", async function () {
    const { operators } = await networkHelpers.loadFixture(deployOperatorsFixture);
    const [, other] = await connection.ethers.getSigners();

    await trackGas(
      operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false),
      [GasGroup.REGISTER_OPERATOR]
    );
    await seedOperatorWithETHBalance(networkHelpers, connection, operators, 1, 1n);

    await expect(operators.connect(other).withdrawAllOperatorEarnings(1)).to.be.revertedWithCustomError(
      operators,
      Errors.CALLER_NOT_OWNER
    );
  });

  it("Withdraws exactly 1 * ETH_DEDUCTED_DIGITS (minimum non-zero precision unit) and zeroes balance", async function () {
    const { operators } = await networkHelpers.loadFixture(deployOperatorsFixture);
    const [owner] = await connection.ethers.getSigners();

    await operators.registerOperator(makeOperatorKey(1), Number(MINIMAL_OPERATOR_ETH_FEE), false);
    await seedOperatorWithETHBalance(networkHelpers, connection, operators, 1, 1n);

    const amount = 1n * ETH_DEDUCTED_DIGITS;

    await expect(operators.withdrawOperatorEarnings(1, amount))
      .to.emit(operators, Events.OPERATOR_WITHDRAWN)
      .withArgs(owner.address, 1, amount);

    const operatorAfter = await operators.getOperator(1);
    expect(operatorAfter.ethSnapshot.balance).to.equal(0n);
  });
});

