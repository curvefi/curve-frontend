import type { Address } from 'viem'
import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import { oneDecimal, oneFloat, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { decimalSum } from '@ui/lib/decimal'
import { seedLendMarketSolvencyQueries } from '../../query-cache.helpers'
import { createIsApprovedStub, createStub, createTransactionStub } from '../../test-stub.utils'
import { depositAssert } from './assert/deposit'
import { createMockLlamaApi, MOCK_CHAIN_ID } from './llama-api.mocks'
import { createBaseSupplyMarket, createSupplyConversions, supplyAssets, supplyShares } from './supply.mocks'

export const createDepositScenario = ({
  approved = true,
  useMax = false,
  maxLimitedBy = 'wallet',
  solvencyPercent = oneFloat(SOLVENCY_THRESHOLDS.solvent, 100),
  controller,
}: {
  approved?: boolean
  useMax?: boolean
  maxLimitedBy?: 'wallet' | 'vault'
  solvencyPercent?: number
  controller?: Address
}) => {
  const max = oneDecimal(20, 100, 2)
  const largerLimit = decimalSum(max, oneDecimal(1, 100, 2))
  const walletBalance = maxLimitedBy === 'wallet' ? max : largerLimit
  const maxDeposit = maxLimitedBy === 'vault' ? max : largerLimit
  const amount = useMax ? max : supplyAssets(oneDecimal(1, 10, 2))
  const balances = {
    collateral: '0',
    borrowed: walletBalance,
    vaultShares: oneDecimal(20, 100, 2),
    gauge: oneDecimal(1, 20, 2),
  } as const
  const currentApy = oneDecimal(0.03, 0.06, 4)
  const futureApy = oneDecimal(0.01, 0.03, 4)
  const depositApprove = createTransactionStub([TEST_TX_HASH])
  const depositIsApproved = approved ? createStub(true) : createIsApprovedStub(depositApprove)
  const maxDepositStub = createStub(maxDeposit)
  const previewDeposit = createStub(supplyShares(amount))
  const estimateGasDeposit = createStub(`${oneInt(80_000, 220_000)}`)
  const estimateGasDepositApprove = createStub(`${oneInt(70_000, 200_000)}`)
  const deposit = createTransactionStub(TEST_TX_HASH)
  const vaultShares = decimalSum(balances.vaultShares, balances.gauge)
  const suppliedAssets = supplyAssets(vaultShares)

  const { market, sharedStubs } = createBaseSupplyMarket({
    walletBalances: balances,
    borrowedBalance: walletBalance,
    currentApy,
    futureApy,
    controller,
    vaultOverrides: {
      ...createSupplyConversions(),
      maxDeposit: maxDepositStub,
      previewDeposit,
      depositIsApproved,
      depositApprove,
      deposit,
      estimateGas: { deposit: estimateGasDeposit, depositApprove: estimateGasDepositApprove },
    },
  })
  seedLendMarketSolvencyQueries({ chainId: MOCK_CHAIN_ID, market, solvencyPercent })

  return {
    input: { amount },
    market,
    llamaApi: createMockLlamaApi(market),
    expected: {
      max,
      solvencyPercent,
      buttonText: approved ? 'Deposit' : 'Approve & Deposit',
      blocked: !!controller || solvencyPercent < SOLVENCY_THRESHOLDS.low,
      actionInfo: {
        supplyApy: futureApy,
        prevSupplyApy: currentApy,
        vaultShares: decimalSum(vaultShares, supplyShares(amount)),
        prevVaultShares: vaultShares,
        suppliedAssets: decimalSum(suppliedAssets, amount),
        prevSuppliedAssets: suppliedAssets,
        symbol: 'crvUSD',
      },
    },
    assert: depositAssert({
      amount,
      approved,
      sharedStubs,
      stubs: {
        maxDeposit: maxDepositStub,
        previewDeposit,
        depositIsApproved,
        depositApprove,
        deposit,
        estimateGasDeposit,
        estimateGasDepositApprove,
      },
    }),
  }
}
