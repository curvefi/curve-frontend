import { oneDecimal, oneInt } from '@cy/support/generators'
import { decimalMinus } from '@ui/lib/decimal'
import { createMockLlamaApi, TEST_ADDRESS, TEST_TX_HASH } from '../mock-loan-test-data'
import { createStub, createTransactionStub } from '../test-stub.utils'
import { createBaseSupplyMarket, createSupplyConversions, oneSupplyShareBalance, supplyAssets } from './supply.mocks'

export const createUnstakeScenario = ({ chainId, isFull = false }: { chainId: number; isFull?: boolean }) => {
  const balances = { collateral: '0', borrowed: '0', vaultShares: '0', gauge: oneSupplyShareBalance() } as const
  const unstakeShares = isFull ? balances.gauge : oneDecimal(1, 10, 2)
  const amount = supplyAssets(unstakeShares)
  const currentApy = oneDecimal(0.03, 0.06, 4)
  const estimateGasUnstake = createStub(`${oneInt(80_000, 220_000)}`)
  const unstake = createTransactionStub(TEST_TX_HASH)
  const conversions = createSupplyConversions()
  const stakedAssets = supplyAssets(balances.gauge)

  const { market, sharedStubs } = createBaseSupplyMarket({
    chainId,
    walletBalances: balances,
    currentApy,
    futureApy: currentApy,
    vaultOverrides: { ...conversions, unstake, estimateGas: { unstake: estimateGasUnstake } },
  })

  return {
    input: { amount },
    market,
    llamaApi: createMockLlamaApi(chainId, market),
    expected: {
      max: stakedAssets,
      actionInfo: {
        supplyApy: currentApy,
        vaultShares: decimalMinus(balances.gauge, unstakeShares),
        prevVaultShares: balances.gauge,
        suppliedAssets: decimalMinus(stakedAssets, amount),
        prevSuppliedAssets: stakedAssets,
        symbol: 'crvUSD',
      },
    },
    assertPreSubmit: () => {
      expect(sharedStubs.walletBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
      expect(sharedStubs.statsRates).to.have.been.calledWithExactly(false, false)
      if (!isFull) expect(conversions.convertToShares).to.have.been.calledWithExactly(amount)
      expect(estimateGasUnstake).to.have.been.calledWithExactly(unstakeShares)
      expect(unstake.callCount).to.equal(0)
    },
    assertSubmit: () => expect(unstake).to.have.been.calledOnceWithExactly(unstakeShares),
    assertBlocked: () => expect(unstake.callCount).to.equal(0),
  }
}
