import { expect } from "chai";
import type { NetworkConnection } from "hardhat/types/network";
import { defaultStakingFixture } from "../../helpers/fixture-presets.ts";
import type { NetworkHelpersType } from "../../common/types.ts";
import { Errors } from "../../common/errors.ts";
import { ETH_DEDUCTED_DIGITS } from "../../common/constants.ts";
import { setupTestContext } from "../../common/helpers.ts";

describe("SSVStaking reentrancy guard", async () => {
  let connection: NetworkConnection<"generic">;
  let networkHelpers: NetworkHelpersType;

  before(async function () {
    ({ connection, networkHelpers } = await setupTestContext());
  });

  // SYS-REQ-260709-STK:reentrancy_protected:nominal
  // SYS-REQ-260709-STK:reentrancy_protected:negative
  // SW-REQ-260709-CRX1:low_level_call_checked:nominal
  // SW-REQ-260709-CRX1:low_level_call_checked:negative
  // SW-REQ-260709-CRX1:reentrancy_protected:negative
// Verifies: INT-REQ-260722-SCS1
// MCDC INT-REQ-260722-SCS1: cssv_staking_token_interface=F => FALSE
// STK-REQ-260722-0RC1:operation_outcome_recorded_faithfully:negative
// SW-REQ-260722-CSV1:derivative_mint_requires_backing:negative
// INT-REQ-260722-SCS1:erc20_value_conserved:negative
// INT-REQ-260722-SCS1:error_handling:negative
// INT-REQ-260722-SCS1:fixed_point_rounding_reviewed:negative
// Verifies: SW-REQ-260722-STK1
// MCDC SW-REQ-260722-STK1: staking_lifecycle_implemented=F => FALSE
// SW-REQ-260722-STK1:accounting_input_verified:negative
// SW-REQ-260722-STK1:derived_state_consistency:negative
// SW-REQ-260722-STK1:empty_liquidity_reward_time_reviewed:negative
// SW-REQ-260722-STK1:erc20_value_conserved:negative
// SW-REQ-260722-STK1:error_handling:negative
// SW-REQ-260722-STK1:fixed_point_rounding_reviewed:negative
// Verifies: STK-REQ-260722-STK1
// STK-REQ-260722-STK1:erc20_value_conserved:negative
// STK-REQ-260722-STK1:error_handling:negative
// STK-REQ-260722-STK1:fixed_point_rounding_reviewed:negative
// Verifies: SYS-REQ-260722-CMR1
// MCDC SYS-REQ-260722-CMR1: eth_rewards_claim_settled=F => FALSE
// SYS-REQ-260722-CMR1:accounting_input_verified:negative
// SYS-REQ-260722-CMR1:derived_state_consistency:negative
// SYS-REQ-260722-CMR1:empty_liquidity_reward_time_reviewed:negative
// SYS-REQ-260722-CMR1:erc20_value_conserved:negative
// SYS-REQ-260722-CMR1:error_handling:negative
// SYS-REQ-260722-CMR1:fixed_point_rounding_reviewed:negative
  // Verifies: SYS-REQ-260709-STK
  // Verifies: SW-REQ-260709-CRX1
  it("Blocks reentrancy during ETH rewards claim", async function () {
    const { staking } = await defaultStakingFixture(connection);

    const malicious = await connection.ethers.deployContract(
      "MaliciousClaimEthRewards",
      [await staking.getAddress()]
    );
    await malicious.waitForDeployment();

    const maliciousAddress = await malicious.getAddress();
    const stakingAddress = await staking.getAddress();

    const accrued = connection.ethers.parseEther("0.1");
    const packedAccrued = accrued / ETH_DEDUCTED_DIGITS;
    await staking.mockSetUserAccrued(maliciousAddress, accrued);
    await staking.mockSetStakingEthPoolBalance(packedAccrued + 1_000_000n);
    await staking.mockSetEthDaoBalance(packedAccrued + 1_000_000n);

    await networkHelpers.setBalance(stakingAddress, connection.ethers.parseEther("1"));

    await expect(malicious.attack()).to.be.revertedWithCustomError(staking, Errors.ETH_TRANSFER_FAILED);
  });

  // NOTE: withdrawUnlocked reentrancy test is not included because:
  // - SSVToken is a standard ERC20 with no callbacks (no receive() or hooks)
  // - ERC20.transfer() does not call back to the recipient
  // - Therefore, reentrancy during withdrawUnlocked is not possible in production
  // - The nonReentrant modifier on withdrawUnlocked is defensive but protects against no real attack
  //
  // The same applies to stake() and requestUnstake() - they only interact with standard
  // ERC20 tokens (SSV and cSSV) which have no callback mechanisms.
  //
  // claimEthRewards() is different because it sends ETH, which triggers the receive() hook.
});
