import type { Address } from 'viem'
import { oneAddress } from '@cy/support/generators'
import { TEST_ADDRESS, TEST_TX_HASH } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import { notFalsy } from '@primitives/objects.utils'
import { createStub, createTransactionStub } from '../../test-stub.utils'
import { supplyClaimAssert } from './assert/supply-claim'
import { createMockLlamaApi } from './llama-api.mocks'
import { createBaseSupplyMarket } from './supply.mocks'

export const createClaimScenario = ({
  chainId,
  claimableCrv = '5.00',
  claimableRewards = [{ amount: '2.50', symbol: 'CVX', token: oneAddress() }],
}: {
  chainId: number
  claimableCrv?: Decimal
  claimableRewards?: { amount: Decimal; symbol: string; token: Address }[]
}) => {
  const claimCrv = createTransactionStub(TEST_TX_HASH)
  const claimRewards = createTransactionStub(TEST_TX_HASH)
  const claimableCrvStub = createStub(claimableCrv)
  const claimableRewardsStub = createStub(claimableRewards)
  const estimateGasClaimCrv = createStub(`${77_000}`)
  const estimateGasClaimRewards = createStub(`${99_000}`)

  const { market } = createBaseSupplyMarket({
    chainId,
    walletBalances: { collateral: '0', borrowed: '0', vaultShares: '0', gauge: '0' },
    currentApy: '0.0400',
    futureApy: '0.0400',
    vaultOverrides: {
      claimableCrv: claimableCrvStub,
      claimableRewards: claimableRewardsStub,
      claimCrv,
      claimRewards,
      estimateGas: { claimCrv: estimateGasClaimCrv, claimRewards: estimateGasClaimRewards },
    },
  })

  const expected = {
    claimableCrv: [TEST_ADDRESS] as const,
    claimableRewards: [TEST_ADDRESS] as const,
    shouldClaimCrv: Number(claimableCrv) > 0,
    shouldClaimRewards: claimableRewards.some(({ amount }) => Number(amount) > 0),
    crvButtonDisabled: Number(claimableCrv) <= 0,
    otherRewardsButtonDisabled: claimableRewards.every(({ amount }) => Number(amount) <= 0),
    table: {
      rows: [
        ...notFalsy(
          Number(claimableCrv) > 0 && { amount: claimableCrv, symbol: 'CRV', notional: Number(claimableCrv) },
        ),
        ...claimableRewards.map(({ amount, symbol }) => ({ amount, symbol, notional: Number(amount) })),
      ],
      totalNotional:
        (Number(claimableCrv) > 0 ? Number(claimableCrv) : 0) +
        claimableRewards.reduce((sum, { amount }) => sum + Number(amount), 0),
    },
  }
  const stubs = {
    claimableCrv: claimableCrvStub,
    claimableRewards: claimableRewardsStub,
    estimateGasClaimCrv,
    estimateGasClaimRewards,
    claimCrv,
    claimRewards,
  }

  return {
    market,
    llamaApi: createMockLlamaApi(chainId, market),
    expected,
    stubs,
    assert: supplyClaimAssert({ expected, stubs }),
  }
}
