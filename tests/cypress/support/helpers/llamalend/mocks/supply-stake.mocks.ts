/* eslint-disable @typescript-eslint/no-unused-expressions */
import type { Address } from 'viem'
import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import { oneDecimal, oneFloat, oneInt } from '@cy/support/generators'
import { decimalSum } from '@ui/lib/decimal'
import { createMockLlamaApi, TEST_ADDRESS, TEST_TX_HASH } from '../mock-loan-test-data'
import { seedLendMarketSolvencyQueries } from '../query-cache.helpers'
import { createIsApprovedStub, createStub, createTransactionStub } from '../test-stub.utils'
import { createBaseSupplyMarket, createSupplyConversions, oneSupplyShareBalance, supplyAssets } from './supply.mocks'

export const createStakeScenario = ({
  chainId,
  approved = true,
  isFull = false,
  hasGauge = true,
  gaugeKilled = false,
  solvencyPercent = oneFloat(SOLVENCY_THRESHOLDS.solvent, 100),
  controller,
}: {
  chainId: number
  approved?: boolean
  isFull?: boolean
  hasGauge?: boolean
  gaugeKilled?: boolean
  solvencyPercent?: number
  controller?: Address
}) => {
  const balances = {
    collateral: '0',
    borrowed: '0',
    vaultShares: oneSupplyShareBalance(),
    gauge: oneDecimal(1, 20, 2),
  } as const
  const stakeShares = isFull ? balances.vaultShares : oneDecimal(1, 10, 2)
  const amount = supplyAssets(stakeShares)
  const currentApy = oneDecimal(0.03, 0.06, 4)
  const stakeApprove = createTransactionStub([TEST_TX_HASH])
  const stakeIsApproved = approved ? createStub(true) : createIsApprovedStub(stakeApprove)
  const estimateGasStake = createStub(`${oneInt(80_000, 220_000)}`)
  const estimateGasStakeApprove = createStub(`${oneInt(70_000, 200_000)}`)
  const stake = createTransactionStub(TEST_TX_HASH)
  const conversions = createSupplyConversions()
  const stakedAssets = supplyAssets(balances.gauge)

  const { market, sharedStubs } = createBaseSupplyMarket({
    chainId,
    walletBalances: balances,
    currentApy,
    futureApy: currentApy,
    hasGauge,
    controller,
    vaultOverrides: {
      ...conversions,
      stakeIsApproved,
      stakeApprove,
      stake,
      isGaugeKilled: createStub(hasGauge ? gaugeKilled : null),
      isGaugeRegistered: createStub(hasGauge ? true : null),
      estimateGas: { stake: estimateGasStake, stakeApprove: estimateGasStakeApprove },
    },
  })
  seedLendMarketSolvencyQueries({ chainId, market, solvencyPercent })

  return {
    input: { amount },
    market,
    llamaApi: createMockLlamaApi(chainId, market),
    expected: {
      max: supplyAssets(balances.vaultShares),
      solvencyPercent,
      actionInfo: {
        supplyApy: currentApy,
        vaultShares: decimalSum(balances.gauge, stakeShares),
        prevVaultShares: balances.gauge,
        suppliedAssets: decimalSum(stakedAssets, amount),
        prevSuppliedAssets: stakedAssets,
        symbol: 'crvUSD',
      },
    },
    assertPreSubmit: () => {
      expect(sharedStubs.walletBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
      expect(sharedStubs.statsRates).to.have.been.calledWithExactly(false, false)
      if (!isFull) expect(conversions.convertToShares).to.have.been.calledWithExactly(amount)
      expect(stakeIsApproved).to.have.been.calledWithExactly(stakeShares)
      if (approved) {
        expect(estimateGasStake).to.have.been.calledWithExactly(stakeShares)
        expect(estimateGasStakeApprove).to.not.have.been.called
      } else {
        expect(estimateGasStakeApprove).to.have.been.calledWithExactly(stakeShares)
      }
      expect(stakeApprove).to.not.have.been.called
      expect(stake).to.not.have.been.called
    },
    assertSubmit: () => {
      expect(estimateGasStake).to.have.been.calledWithExactly(stakeShares)
      expect(stake).to.have.been.calledOnceWithExactly(stakeShares)
      if (approved) expect(stakeApprove).to.not.have.been.called
      else expect(stakeApprove).to.have.been.calledOnceWithExactly(stakeShares)
    },
    assertBlocked: () => {
      expect(stakeApprove).to.not.have.been.called
      expect(stake).to.not.have.been.called
    },
  }
}
