import { getAddress } from 'viem'
import { oneAddress, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/llamalend/mock-loan-test-data'
import { createStub, createTransactionStub } from '@cy/support/helpers/llamalend/test-stub.utils'
import { createBaseGaugePool } from './gauge-management.mocks'

export const createAddRewardTokenScenario = ({
  chainId,
  rewardsAvailable = true,
}: {
  chainId: number
  rewardsAvailable?: boolean
}) => {
  const rewardTokenId = getAddress(oneAddress())
  const distributorId = oneAddress()
  const addReward = createTransactionStub(TEST_TX_HASH)
  const estimateAdd = createStub(oneInt(80_000, 220_000))
  const { curve, pool } = createBaseGaugePool({
    chainId,
    rewardTokenId,
    gaugeOverrides: {
      gaugeDistributors: createStub({}),
      isDepositRewardAvailable: createStub(rewardsAvailable),
      addReward,
      estimateGas: { addReward: estimateAdd },
    },
  })

  return {
    curve,
    pool,
    input: { rewardTokenId, distributorId },
    assertBlocked: () => expect(addReward.callCount).to.equal(0),
    assertPreSubmit: () => {
      expect(addReward.callCount).to.equal(0)
      expect(estimateAdd).to.have.been.calledWithExactly(rewardTokenId, distributorId)
    },
    assertSubmit: () => expect(addReward).to.have.been.calledOnceWithExactly(rewardTokenId, distributorId),
  }
}
