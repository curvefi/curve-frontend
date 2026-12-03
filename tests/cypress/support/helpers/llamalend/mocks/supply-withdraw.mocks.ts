/* eslint-disable @typescript-eslint/no-unused-expressions */
import { oneDecimal, oneInt } from '@cy/support/generators'
import type { Decimal } from '@primitives/decimal.utils'
import { decimalMinus, decimalSum } from '@ui/lib/decimal'
import { createMockLlamaApi, TEST_ADDRESS, TEST_TX_HASH } from '../mock-loan-test-data'
import { createStub, createTransactionStub } from '../test-stub.utils'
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
    assertPreSubmit: () => {
      expect(sharedStubs.walletBalances).to.have.been.calledWithExactly(TEST_ADDRESS)
      expect(sharedStubs.statsRates).to.have.been.calledWithExactly(false, false)
      expect(sharedStubs.statsFutureRates).to.have.been.calledWithExactly(decimalMinus('0', amount), '0', false)
      expect(maxWithdraw).to.have.been.calledWithExactly(TEST_ADDRESS)
      expect(maxRedeem).to.have.been.calledWithExactly(TEST_ADDRESS)
      if (redeemAll) expect(previewWithdraw).to.not.have.been.called
      else expect(previewWithdraw).to.have.been.calledWithExactly(amount)
      expect(redeemAll ? estimateGasRedeem : estimateGasWithdraw).to.have.been.calledWithExactly(submitAmount)
      expect(withdraw).to.not.have.been.called
      expect(redeem).to.not.have.been.called
    },
    assertSubmit: () => {
      expect(redeemAll ? redeem : withdraw).to.have.been.calledOnceWithExactly(submitAmount)
      expect(redeemAll ? withdraw : redeem).to.not.have.been.called
      if (!redeemAll) expect(estimateGasRedeem).to.not.have.been.called
    },
    assertBlocked: () => {
      expect(withdraw).to.not.have.been.called
      expect(redeem).to.not.have.been.called
    },
  }
}
