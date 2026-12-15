import type { Address } from 'viem'
import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import { oneDecimal, oneFloat, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { decimalSum } from '@ui/lib/decimal'
import { seedLendMarketSolvencyQueries } from '../../query-cache.helpers'
import { createIsApprovedStub, createStub, createTransactionStub } from '../../test-stub.utils'
import { stakeAssert } from './assert/stake'
import { createMockLlamaApi, MOCK_CHAIN_ID } from './llama-api.mocks'
import { createBaseSupplyMarket, createSupplyConversions, oneSupplyShareBalance, supplyAssets } from './supply.mocks'

export const createStakeScenario = ({
  approved = true,
  useMax = false,
  hasGauge = true,
  gaugeKilled = false,
  solvencyPercent = oneFloat(SOLVENCY_THRESHOLDS.solvent, 100),
  controller,
}: {
  approved?: boolean
  useMax?: boolean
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
  const stakeShares = useMax ? balances.vaultShares : oneDecimal(1, 10, 2)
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
  seedLendMarketSolvencyQueries({ chainId: MOCK_CHAIN_ID, market, solvencyPercent })

  return {
    input: { amount },
    market,
    llamaApi: createMockLlamaApi(market),
    expected: {
      max: supplyAssets(balances.vaultShares),
      solvencyPercent,
      buttonText: approved ? 'Stake' : 'Approve & Stake',
      blocked: !!controller || solvencyPercent < SOLVENCY_THRESHOLDS.low,
      actionInfo: {
        supplyApy: currentApy,
        vaultShares: decimalSum(balances.gauge, stakeShares),
        prevVaultShares: balances.gauge,
        suppliedAssets: decimalSum(stakedAssets, amount),
        prevSuppliedAssets: stakedAssets,
        symbol: 'crvUSD',
      },
    },
    assert: stakeAssert({
      amount,
      stakeShares,
      approved,
      useMax,
      sharedStubs,
      stubs: {
        convertToShares: conversions.convertToShares,
        stakeIsApproved,
        stakeApprove,
        stake,
        estimateGasStake,
        estimateGasStakeApprove,
      },
    }),
  }
}
