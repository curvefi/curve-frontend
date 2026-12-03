import { getAddress, parseUnits } from 'viem'
import { oneAddress, oneDecimal, oneInt } from '@cy/support/generators'
import { TEST_ADDRESS, TEST_TX_HASH } from '@cy/support/helpers/llamalend/mock-loan-test-data'
import { seedErc20BalanceForAddresses } from '@cy/support/helpers/llamalend/query-cache.helpers'
import { createIsApprovedStub, createStub, createTransactionStub } from '@cy/support/helpers/llamalend/test-stub.utils'
import { setTokenUsdRateQueryData } from '@evm-ui/queries/token-usd-rate.query'
import { TIME_FRAMES } from '@ui/lib/time'
import { createBaseGaugePool } from './gauge-management.mocks'

export const createDepositRewardScenario = ({
  chainId,
  approved = true,
  useMax = false,
}: {
  chainId: number
  approved?: boolean
  useMax?: boolean
}) => {
  const rewardTokenId = getAddress(oneAddress())
  const userBalance = oneDecimal(20, 100, 2)
  const amount = useMax ? userBalance : oneDecimal(1, 10, 2)
  const epoch = oneInt(2, 8) * TIME_FRAMES.WEEK
  const depositReward = createTransactionStub(TEST_TX_HASH)
  const depositRewardApprove = createTransactionStub([TEST_TX_HASH])
  const depositRewardIsApproved = approved ? createStub(true) : createIsApprovedStub(depositRewardApprove)
  const estimateDeposit = createStub(oneInt(80_000, 220_000))
  const estimateApprove = createStub(oneInt(70_000, 200_000))
  const { curve, pool } = createBaseGaugePool({
    chainId,
    rewardTokenId,
    gaugeOverrides: {
      gaugeDistributors: createStub({ [rewardTokenId]: TEST_ADDRESS }),
      depositReward,
      depositRewardApprove,
      depositRewardIsApproved,
      estimateGas: { depositReward: estimateDeposit, depositRewardApprove: estimateApprove },
    },
  })
  seedErc20BalanceForAddresses({
    chainId,
    tokenAddress: rewardTokenId,
    addresses: [TEST_ADDRESS],
    rawBalance: parseUnits(userBalance, 18),
  })
  setTokenUsdRateQueryData({ chainId, tokenAddress: rewardTokenId }, 1)

  const assertBlocked = () => {
    expect(depositReward.callCount).to.equal(0)
    expect(depositRewardApprove.callCount).to.equal(0)
  }

  return {
    curve,
    pool,
    input: { rewardTokenId, amount, epoch },
    expected: { max: userBalance },
    assertBlocked,
    assertPreSubmit: () => {
      assertBlocked()
      expect(depositRewardIsApproved).to.have.been.calledWithExactly(rewardTokenId, amount)
      if (approved) expect(estimateDeposit).to.have.been.calledWithExactly(rewardTokenId, amount, epoch)
      else expect(estimateApprove).to.have.been.calledWithExactly(rewardTokenId, amount)
    },
    assertSubmit: () => {
      expect(depositReward).to.have.been.calledOnceWithExactly(rewardTokenId, amount, epoch)
      if (approved) expect(depositRewardApprove.callCount).to.equal(0)
      else expect(depositRewardApprove).to.have.been.calledOnceWithExactly(rewardTokenId, amount)
    },
  }
}
