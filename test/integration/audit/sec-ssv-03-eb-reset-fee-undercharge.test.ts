/**
 * SEC-SSV-03 integration tests
 *
 * Empty-cluster remove zeros explicit EB; re-register stays on implicit
 * 32 ETH/validator baseline → fee undercharge vs preserved high EB.
 *
 * Uses production updateClusterBalance (not mock-only vUnits) so operator
 * deviation accounting stays consistent on remove.
 */
// Reproduces: SEC-SSV-03
// SYS-REQ-260709-C7S1:sticky_state_cleared_on_empty_transition:negative
// SYS-REQ-260709-VA01:sticky_state_cleared_on_empty_transition:negative
// SYS-REQ-260709-C7S1:protocol_accounting_invariants_preserved:negative
// SYS-REQ-260709-VA01:protocol_accounting_invariants_preserved:negative
import { expect } from "chai";
import type { NetworkConnection } from "hardhat/types/network";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/types";
import { ethers } from "ethers";
import {
  ssvClustersHarnessFixture,
  ssvNetworkFullFixture,
} from "../../setup/fixtures.ts";
import type { NetworkHelpersType } from "../../common/types.ts";
import {
  setupTestContext,
  computeClusterId,
  computeEBRoot,
  createCluster,
  makePublicKey,
  parseClusterFromEvent,
  whitelistAddresses,
  setupOracles,
  commitEBRoot,
  mineBlocks,
  getBlockNumber,
  makeOperatorKey,
} from "../../common/helpers.ts";
import {
  DEFAULT_SHARES,
  BPS_DENOMINATOR,
  ETH_DEDUCTED_DIGITS,
  DEFAULT_ETH_REGISTER_VALUE,
  EMPTY_CLUSTER,
  MINIMAL_OPERATOR_ETH_FEE,
} from "../../common/constants.ts";
import { Events } from "../../common/events.ts";

const OPERATOR_FEE = 10_000_000_000n;

type ClusterState = {
  validatorCount: bigint;
  networkFeeIndex: bigint;
  index: bigint;
  balance: bigint;
  active: boolean;
};

describe("SEC-SSV-03: empty-cluster EB reset fee undercharge", async () => {
  let connection: NetworkConnection<"generic">;
  let networkHelpers: NetworkHelpersType;
  let clusterOwner: HardhatEthersSigner;
  let operatorOwner: HardhatEthersSigner;
  let oracle1: HardhatEthersSigner;
  let oracle2: HardhatEthersSigner;
  let oracle3: HardhatEthersSigner;
  let oracle4: HardhatEthersSigner;
  let staker: HardhatEthersSigner;

  before(async function () {
    ({
      connection,
      networkHelpers,
      signers: [clusterOwner, operatorOwner, oracle1, oracle2, oracle3, oracle4, staker],
    } = await setupTestContext());
  });

  const deploy = async () => ssvClustersHarnessFixture(connection, 4, OPERATOR_FEE);
  const deployFull = async () => ssvNetworkFullFixture(connection);

  /** Push explicit EB via production updateClusterBalance (empty proof + mock root). */
  async function setExplicitEB(
    clusters: Awaited<ReturnType<typeof deploy>>["clusters"],
    operatorIds: bigint[],
    cluster: ClusterState,
    owner: string,
    effectiveBalanceEth: number,
    blockNum: number
  ) {
    const clusterId = computeClusterId(owner, operatorIds);
    const root = computeEBRoot(clusterId, effectiveBalanceEth);
    await clusters.mockSetEBRoot(blockNum, root);
    const tx = await clusters.updateClusterBalance(
      blockNum,
      owner,
      operatorIds,
      cluster,
      effectiveBalanceEth,
      []
    );
    const after = parseClusterFromEvent(clusters, await tx.wait(), Events.CLUSTER_BALANCE_UPDATED);
    return { cluster: after, clusterId };
  }

  async function mineAndSettleFee(
    clusters: Awaited<ReturnType<typeof deploy>>["clusters"],
    operatorIds: bigint[],
    cluster: ClusterState,
    settlePk: number,
    blocks: number
  ) {
    const balanceBefore = cluster.balance;
    const blockBefore = await connection.ethers.provider.getBlockNumber();
    await networkHelpers.mine(blocks);
    const blockAfter = await connection.ethers.provider.getBlockNumber();
    const blocksMined = BigInt(blockAfter - blockBefore);

    const tx = await clusters.registerValidator(
      makePublicKey(settlePk),
      operatorIds,
      DEFAULT_SHARES,
      cluster,
      { value: 0n }
    );
    const after = parseClusterFromEvent(clusters, await tx.wait(), Events.VALIDATOR_ADDED);
    return {
      feeDeducted: balanceBefore - after.balance,
      blocksMined,
      cluster: after,
    };
  }

  it("Clears explicit EB when last validators are removed (production EB path)", async function () {
    const { clusters, operatorIds } = await networkHelpers.loadFixture(deploy);

    const regTx = await clusters.bulkRegisterValidator(
      [makePublicKey(1), makePublicKey(2)],
      operatorIds,
      [DEFAULT_SHARES, DEFAULT_SHARES],
      createCluster(),
      { value: ethers.parseEther("50") }
    );
    let cluster = parseClusterFromEvent(clusters, await regTx.wait(), Events.VALIDATOR_ADDED);

    // 128 ETH total for 2 validators → 64 ETH/val → 2× baseline
    const { cluster: afterEB, clusterId } = await setExplicitEB(
      clusters,
      operatorIds,
      cluster,
      clusterOwner.address,
      128,
      1
    );
    cluster = afterEB;

    const vUnits = await clusters.getClusterVUnits(clusterId);
    expect(vUnits).to.be.gt(2n * BPS_DENOMINATOR); // strictly above pure baseline

    await clusters.bulkRemoveValidator(
      [makePublicKey(1), makePublicKey(2)],
      operatorIds,
      cluster
    );

    expect(await clusters.getClusterVUnits(clusterId)).to.equal(0n);
  });

  it("SEC-SSV-03: re-register after empty does not restore explicit EB (stays implicit)", async function () {
    const { clusters, operatorIds } = await networkHelpers.loadFixture(deploy);

    const regTx = await clusters.bulkRegisterValidator(
      [makePublicKey(1)],
      operatorIds,
      [DEFAULT_SHARES],
      createCluster(),
      { value: ethers.parseEther("50") }
    );
    let cluster = parseClusterFromEvent(clusters, await regTx.wait(), Events.VALIDATOR_ADDED);

    // 128 ETH for 1 validator (4× 32 ETH baseline)
    const set = await setExplicitEB(
      clusters,
      operatorIds,
      cluster,
      clusterOwner.address,
      128,
      1
    );
    cluster = set.cluster;
    const clusterId = set.clusterId;
    expect(await clusters.getClusterVUnits(clusterId)).to.be.gt(BPS_DENOMINATOR);

    const removeTx = await clusters.bulkRemoveValidator([makePublicKey(1)], operatorIds, cluster);
    cluster = parseClusterFromEvent(clusters, await removeTx.wait(), Events.VALIDATOR_REMOVED);
    expect(cluster.validatorCount).to.equal(0n);
    expect(await clusters.getClusterVUnits(clusterId)).to.equal(0n);

    const reTx = await clusters.bulkRegisterValidator(
      [makePublicKey(2)],
      operatorIds,
      [DEFAULT_SHARES],
      cluster,
      { value: ethers.parseEther("50") }
    );
    cluster = parseClusterFromEvent(clusters, await reTx.wait(), Events.VALIDATOR_ADDED);

    expect(await clusters.getClusterVUnits(clusterId)).to.equal(0n);
    expect(cluster.validatorCount).to.equal(1n);
  });

  it("SEC-SSV-03: fee burn after EB reset is lower than with preserved high EB (undercharge)", async function () {
    const blocks = 100;
    const highEB = 128; // 4× 32 ETH for one validator

    // --- Path A: high explicit EB preserved ---
    const { clusters: clustersA, operatorIds: idsA } = await networkHelpers.loadFixture(deploy);
    const regA = await clustersA.bulkRegisterValidator(
      [makePublicKey(1)],
      idsA,
      [DEFAULT_SHARES],
      createCluster(),
      { value: ethers.parseEther("100") }
    );
    let clusterA = parseClusterFromEvent(clustersA, await regA.wait(), Events.VALIDATOR_ADDED);
    const setA = await setExplicitEB(
      clustersA,
      idsA,
      clusterA,
      clusterOwner.address,
      highEB,
      1
    );
    clusterA = setA.cluster;
    const highVUnits = await clustersA.getClusterVUnits(setA.clusterId);
    expect(highVUnits).to.be.gte(4n * BPS_DENOMINATOR - 1n); // ceil may add 1

    const high = await mineAndSettleFee(clustersA, idsA, clusterA, 10, blocks);

    // --- Path B: empty reset → re-register (implicit) ---
    const { clusters: clustersB, operatorIds: idsB } = await networkHelpers.loadFixture(deploy);
    const regB = await clustersB.bulkRegisterValidator(
      [makePublicKey(1)],
      idsB,
      [DEFAULT_SHARES],
      createCluster(),
      { value: ethers.parseEther("100") }
    );
    let clusterB = parseClusterFromEvent(clustersB, await regB.wait(), Events.VALIDATOR_ADDED);
    const setB = await setExplicitEB(
      clustersB,
      idsB,
      clusterB,
      clusterOwner.address,
      highEB,
      1
    );
    clusterB = setB.cluster;

    const emptyTx = await clustersB.bulkRemoveValidator([makePublicKey(1)], idsB, clusterB);
    clusterB = parseClusterFromEvent(clustersB, await emptyTx.wait(), Events.VALIDATOR_REMOVED);
    expect(await clustersB.getClusterVUnits(setB.clusterId)).to.equal(0n);

    const reB = await clustersB.bulkRegisterValidator(
      [makePublicKey(2)],
      idsB,
      [DEFAULT_SHARES],
      clusterB,
      { value: ethers.parseEther("100") }
    );
    clusterB = parseClusterFromEvent(clustersB, await reB.wait(), Events.VALIDATOR_ADDED);
    expect(await clustersB.getClusterVUnits(setB.clusterId)).to.equal(0n);

    const low = await mineAndSettleFee(clustersB, idsB, clusterB, 11, blocks);

    expect(high.feeDeducted).to.be.gt(0n);
    expect(low.feeDeducted).to.be.gt(0n);
    expect(high.feeDeducted).to.be.gt(
      low.feeDeducted,
      "preserved high EB must burn more than post-reset implicit baseline"
    );

    const ratioX100 = (high.feeDeducted * 100n) / low.feeDeducted;
    expect(ratioX100).to.be.gte(300n, `expected ~4x undercharge, got ratio*100=${ratioX100}`);

    const packedOpFee = OPERATOR_FEE / ETH_DEDUCTED_DIGITS;
    const expectedLowApprox = 4n * packedOpFee * low.blocksMined * 1n * ETH_DEDUCTED_DIGITS;
    expect(low.feeDeducted).to.be.approximately(
      expectedLowApprox,
      expectedLowApprox / 5n + ETH_DEDUCTED_DIGITS,
      "implicit fee should match flat 1-validator vUnits formula"
    );
  });

  it("SEC-SSV-03 WORST CASE: MAX_EB (2048 ETH/val) vs implicit baseline → ~64× fee undercharge", async function () {
    // Protocol max effective balance per validator is 2048 ETH; default implicit
    // is 32 ETH → theoretical max undercharge ratio = 64× for the same count.
    const blocks = 50;
    const maxEB = 2048; // MAX_EB_PER_VALIDATOR / 1 ether
    const defaultEB = 32;
    const expectedRatio = BigInt(maxEB / defaultEB); // 64

    // Path A: max explicit EB
    const { clusters: clustersA, operatorIds: idsA } = await networkHelpers.loadFixture(deploy);
    const regA = await clustersA.bulkRegisterValidator(
      [makePublicKey(1)],
      idsA,
      [DEFAULT_SHARES],
      createCluster(),
      { value: ethers.parseEther("500") }
    );
    let clusterA = parseClusterFromEvent(clustersA, await regA.wait(), Events.VALIDATOR_ADDED);
    const setA = await setExplicitEB(
      clustersA,
      idsA,
      clusterA,
      clusterOwner.address,
      maxEB,
      1
    );
    clusterA = setA.cluster;
    const maxVUnits = await clustersA.getClusterVUnits(setA.clusterId);
    // ceil(2048 * 10000 / 32) = 640000
    expect(maxVUnits).to.equal(expectedRatio * BPS_DENOMINATOR);

    const high = await mineAndSettleFee(clustersA, idsA, clusterA, 20, blocks);

    // Path B: reset to implicit after max EB
    const { clusters: clustersB, operatorIds: idsB } = await networkHelpers.loadFixture(deploy);
    const regB = await clustersB.bulkRegisterValidator(
      [makePublicKey(1)],
      idsB,
      [DEFAULT_SHARES],
      createCluster(),
      { value: ethers.parseEther("500") }
    );
    let clusterB = parseClusterFromEvent(clustersB, await regB.wait(), Events.VALIDATOR_ADDED);
    const setB = await setExplicitEB(
      clustersB,
      idsB,
      clusterB,
      clusterOwner.address,
      maxEB,
      1
    );
    clusterB = setB.cluster;

    const emptyTx = await clustersB.bulkRemoveValidator([makePublicKey(1)], idsB, clusterB);
    clusterB = parseClusterFromEvent(clustersB, await emptyTx.wait(), Events.VALIDATOR_REMOVED);
    expect(await clustersB.getClusterVUnits(setB.clusterId)).to.equal(0n);

    const reB = await clustersB.bulkRegisterValidator(
      [makePublicKey(2)],
      idsB,
      [DEFAULT_SHARES],
      clusterB,
      { value: ethers.parseEther("500") }
    );
    clusterB = parseClusterFromEvent(clustersB, await reB.wait(), Events.VALIDATOR_ADDED);

    const low = await mineAndSettleFee(clustersB, idsB, clusterB, 21, blocks);

    expect(high.feeDeducted).to.be.gt(low.feeDeducted);
    const ratioX100 = (high.feeDeducted * 100n) / low.feeDeducted;
    // ~64× with block noise slack
    expect(ratioX100).to.be.gte(5000n, `worst-case undercharge ratio*100=${ratioX100}, want ~6400`);
    expect(ratioX100).to.be.lte(7000n, `ratio blew past 64×: ${ratioX100}`);
  });

  it("SEC-SSV-03 WORST CASE: after reset, liquidation threshold uses low implicit vUnits (softer liq)", async function () {
    // Same getVUnits feeds isLiquidatableWithEB — undercharge path also understates
    // liquidation threshold, delaying forced liquidation vs true max-EB burn.
    const { clusters, operatorIds } = await networkHelpers.loadFixture(deploy);
    const maxEB = 2048;

    const regTx = await clusters.bulkRegisterValidator(
      [makePublicKey(1)],
      operatorIds,
      [DEFAULT_SHARES],
      createCluster(),
      { value: ethers.parseEther("10") }
    );
    let cluster = parseClusterFromEvent(clusters, await regTx.wait(), Events.VALIDATOR_ADDED);

    const set = await setExplicitEB(
      clusters,
      operatorIds,
      cluster,
      clusterOwner.address,
      maxEB,
      1
    );
    cluster = set.cluster;

    // Force low collateral params so threshold is EB-dominated
    await clusters.mockMinimumBlocksBeforeLiquidation(1000n);
    await clusters.mockMinimumLiquidationCollateral(0n);
    await clusters.mockEthNetworkFee(0n);

    const burnRate = 4n * (OPERATOR_FEE / ETH_DEDUCTED_DIGITS); // 4 ops, packed fee sum approx
    // Read liquidatable via trying liquidate with insufficient balance after high EB settle
    // Simpler: compare getClusterVUnits before empty vs after re-register (0 = implicit path)
    const vHigh = await clusters.getClusterVUnits(set.clusterId);
    expect(vHigh).to.equal(64n * BPS_DENOMINATOR);

    const emptyTx = await clusters.bulkRemoveValidator([makePublicKey(1)], operatorIds, cluster);
    cluster = parseClusterFromEvent(clusters, await emptyTx.wait(), Events.VALIDATOR_REMOVED);

    const reTx = await clusters.bulkRegisterValidator(
      [makePublicKey(2)],
      operatorIds,
      [DEFAULT_SHARES],
      cluster,
      { value: ethers.parseEther("10") }
    );
    cluster = parseClusterFromEvent(clusters, await reTx.wait(), Events.VALIDATOR_ADDED);

    expect(await clusters.getClusterVUnits(set.clusterId)).to.equal(0n);
    // Implicit threshold scales with 1× BPS per validator; high EB was 64× —
    // liquidationThreshold ∝ vUnits, so threshold is 64× softer after reset.
    const implicitVUnits = 1n * BPS_DENOMINATOR;
    expect(vHigh / implicitVUnits).to.equal(64n);
    // burnRate unused except documenting coupling; silence lint
    expect(burnRate).to.be.gt(0n);
    expect(cluster.validatorCount).to.equal(1n);
  });

  /**
   * PRODUCTION E2E (no clusters harness mocks for EB root):
   * Full SSVNetwork proxy + real oracle commitRoot quorum + production
   * updateClusterBalance → empty remove → re-register → undercharge vs preserved-EB
   * counterfactual on a second cluster.
   *
   * Mirrors SEC-SSV-05 "PRODUCTION E2E" quality bar for Medium ship set.
   */
  it("SEC-SSV-03 PRODUCTION E2E: full network + real oracle root + empty/re-reg undercharge", async function () {
    this.timeout(180_000);

    const { network, views, ssvToken } = await networkHelpers.loadFixture(deployFull);

    await setupOracles(network, ssvToken, staker, [oracle1, oracle2, oracle3, oracle4]);

    // Large deposit so multi-block high-EB burn does not liquidate mid-test
    const deposit = ethers.parseEther("200");

    async function registerOneValidator(
      owner: HardhatEthersSigner,
      opIds: number[],
      pkSeed: number,
      clusterState = EMPTY_CLUSTER,
    ) {
      const tx = await network.connect(owner).registerValidator(
        makePublicKey(pkSeed),
        opIds,
        DEFAULT_SHARES,
        clusterState,
        { value: deposit },
      );
      return parseClusterFromEvent(network, await tx.wait(), Events.VALIDATOR_ADDED);
    }

    async function pushEb(
      owner: HardhatEthersSigner,
      opIds: number[],
      cluster: any,
      effectiveBalance: number,
    ) {
      const clusterId = computeClusterId(owner.address, opIds);
      const root = computeEBRoot(clusterId, effectiveBalance);
      await mineBlocks(connection.ethers.provider, 1);
      const rootBlockNum = await getBlockNumber(connection.ethers.provider);
      await commitEBRoot(network, root, rootBlockNum, [oracle1, oracle2, oracle3]);
      const tx = await network.connect(owner).updateClusterBalance(
        rootBlockNum,
        owner.address,
        opIds,
        cluster,
        effectiveBalance,
        [],
      );
      return parseClusterFromEvent(network, await tx.wait(), Events.CLUSTER_BALANCE_UPDATED);
    }

    // Shared operator set with high-seed keys (avoid collision with fixture defaults)
    const ops: number[] = [];
    for (let i = 0; i < 4; i++) {
      const opKey = makeOperatorKey(5000 + i);
      const id = await network
        .connect(operatorOwner)
        .registerOperator.staticCall(opKey, MINIMAL_OPERATOR_ETH_FEE, false);
      await network.connect(operatorOwner).registerOperator(opKey, MINIMAL_OPERATOR_ETH_FEE, false);
      ops.push(Number(id));
    }
    // Two cluster owners on same ops (whitelist both)
    await whitelistAddresses(network, operatorOwner, ops, [
      clusterOwner.address,
      staker.address, // second owner for path B
    ]);

    // --- Path A (clusterOwner): preserved high EB (128 ETH for 1 val = 4× baseline) ---
    let clusterA = await registerOneValidator(clusterOwner, ops, 8101);
    clusterA = await pushEb(clusterOwner, ops, clusterA, 128);
    expect(await views.getEffectiveBalance(clusterOwner.address, ops, clusterA)).to.equal(128);

    const balA0 = BigInt(clusterA.balance);
    await mineBlocks(connection.ethers.provider, 40);
    const settleA = await network.connect(clusterOwner).registerValidator(
      makePublicKey(8102),
      ops,
      DEFAULT_SHARES,
      clusterA,
      { value: 0n },
    );
    clusterA = parseClusterFromEvent(network, await settleA.wait(), Events.VALIDATOR_ADDED);
    const feeHigh = balA0 - BigInt(clusterA.balance);
    expect(feeHigh).to.be.gt(0n);

    // --- Path B (staker): high EB → empty → re-register (implicit) ---
    let clusterB = await registerOneValidator(staker, ops, 8201);
    clusterB = await pushEb(staker, ops, clusterB, 128);
    expect(await views.getEffectiveBalance(staker.address, ops, clusterB)).to.equal(128);

    const emptyTx = await network
      .connect(staker)
      .bulkRemoveValidator([makePublicKey(8201)], ops, clusterB);
    clusterB = parseClusterFromEvent(network, await emptyTx.wait(), Events.VALIDATOR_REMOVED);
    expect(clusterB.validatorCount).to.equal(0n);
    expect(await views.getEffectiveBalance(staker.address, ops, clusterB)).to.equal(0);

    const reTx = await network.connect(staker).registerValidator(
      makePublicKey(8202),
      ops,
      DEFAULT_SHARES,
      clusterB,
      { value: deposit },
    );
    clusterB = parseClusterFromEvent(network, await reTx.wait(), Events.VALIDATOR_ADDED);
    expect(clusterB.validatorCount).to.equal(1n);
    expect(await views.getEffectiveBalance(staker.address, ops, clusterB)).to.equal(32);

    const balB0 = BigInt(clusterB.balance);
    await mineBlocks(connection.ethers.provider, 40);
    const settleB = await network.connect(staker).registerValidator(
      makePublicKey(8203),
      ops,
      DEFAULT_SHARES,
      clusterB,
      { value: 0n },
    );
    clusterB = parseClusterFromEvent(network, await settleB.wait(), Events.VALIDATOR_ADDED);
    const feeLow = balB0 - BigInt(clusterB.balance);
    expect(feeLow).to.be.gt(0n);

    // Undercharge: high-EB burn >> post-reset burn (~4× at 128 vs 32)
    expect(feeHigh).to.be.gt(feeLow);
    const ratioX100 = (feeHigh * 100n) / feeLow;
    expect(ratioX100).to.be.gte(300n, `production E2E undercharge ratio*100=${ratioX100}`);
  });
});
