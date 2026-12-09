import { oneDecimal, oneInt } from '@cy/support/generators'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import { decimalMinus, decimalSum } from '@ui/lib/decimal'
import { createStub, createTransactionStub } from '../../test-stub.utils'
import { withdrawAssert } from './assert/withdraw'
import { createMockLlamaApi } from './llama-api.mocks'
import {
  createBaseSupplyMarket,
  createSupplyConversions,
  oneSupplyShareBalance,
  supplyAssets,
  supplyShares,
} from './supply.mocks'

export const createWithdrawScenario = ({
  chainId,
  useMax = false,
  depositedShares = oneSupplyShareBalance(),
  liquidityLimited = false,
  maxWithdrawBelowShareValue = false,
}: {
  chainId: number
  useMax?: boolean
  depositedShares?: Decimal
  liquidityLimited?: boolean
  maxWithdrawBelowShareValue?: boolean
}) => {
  const stakedShares = oneDecimal(1, 20, 2)
  const maxRedeemShares = liquidityLimited ? oneDecimal(10, 20, 2) : depositedShares
  const maxWithdrawAmount = maxWithdrawBelowShareValue
    ? decimalMinus(supplyAssets(maxRedeemShares), oneDecimal(0.01, 1, 2))
    : supplyAssets(maxRedeemShares)
  const amount = useMax ? maxWithdrawAmount : supplyAssets(oneDecimal(1, 10, 2))
  const redeemAll = useMax && !liquidityLimited
  const submitAmount = redeemAll ? depositedShares : amount
  const balances = { collateral: '0', borrowed: '0', vaultShares: depositedShares, gauge: stakedShares } as const
  const currentApy = oneDecimal(0.03, 0.06, 4)
  const futureApy = oneDecimal(0.06, 0.09, 4)
  const maxWithdraw = createStub(maxWithdrawAmount)
  const maxRedeem = createStub(maxRedeemShares)
  const previewWithdraw = createStub(supplyShares(amount))
  const estimateGasWithdraw = createStub(`${oneInt(80_000, 220_000)}`)
  const estimateGasRedeem = createStub(`${oneInt(80_000, 220_000)}`)
  const withdraw = createTransactionStub(TEST_TX_HASH)
  const redeem = createTransactionStub(TEST_TX_HASH)
  const vaultShares = decimalSum(depositedShares, stakedShares)
  const suppliedAssets = decimalSum(supplyAssets(depositedShares), supplyAssets(stakedShares))

  const { market, sharedStubs } = createBaseSupplyMarket({
    chainId,
    walletBalances: balances,
    currentApy,
    futureApy,
    vaultOverrides: {
      ...createSupplyConversions(),
      maxWithdraw,
      maxRedeem,
      previewWithdraw,
      withdraw,
      redeem,
      estimateGas: { withdraw: estimateGasWithdraw, redeem: estimateGasRedeem },
    },
  })

  return {
    input: { amount },
    market,
    llamaApi: createMockLlamaApi(chainId, market),
    expected: {
      max: maxWithdrawAmount,
      buttonText: redeemAll ? 'Withdraw All' : 'Withdraw',
      actionInfo: {
        supplyApy: futureApy,
        prevSupplyApy: currentApy,
        vaultShares: decimalMinus(vaultShares, redeemAll ? depositedShares : supplyShares(amount)),
        prevVaultShares: vaultShares,
        suppliedAssets: decimalMinus(suppliedAssets, amount),
        prevSuppliedAssets: suppliedAssets,
        symbol: 'crvUSD',
      },
    },
    assert: withdrawAssert({
      amount,
      submitAmount,
      redeemAll,
      sharedStubs,
      stubs: { maxWithdraw, maxRedeem, previewWithdraw, withdraw, redeem, estimateGasWithdraw, estimateGasRedeem },
    }),
  }
}
