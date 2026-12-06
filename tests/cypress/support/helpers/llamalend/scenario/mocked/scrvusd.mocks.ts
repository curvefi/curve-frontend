import { parseUnits } from 'viem'
import { oneBool, oneDecimal, oneInt } from '@cy/support/generators'
import { CRVUSD_ADDRESS, SCRVUSD_VAULT_ADDRESS } from '@evm-ui/utils'
import { decimalDiv, decimalMinus, decimalMultiply, decimalSum } from '@ui/lib/decimal'
import { createMockLlamaApi, TEST_ADDRESS, TEST_TX_HASH } from '../../mock-loan-test-data'
import { createMockLendMarket } from '../../mock-market.helpers'
import { seedErc20BalanceForAddresses } from '../../query-cache.helpers'
import { CRVUSD_DECIMALS } from '../../supply/supply-setup.helpers'
import { createIsApprovedStub, createStub, createTransactionStub, type TestStub } from '../../test-stub.utils'
import { scrvUsdDepositAssert } from './assert/scrvusd-deposit'
import { scrvUsdWithdrawAssert } from './assert/scrvusd-withdraw'

const BALANCE_RANGE = { min: 10, max: 10_000 }
const EXCHANGE_RATE_RANGE = { min: 0.7, max: 0.99 }
const PARTIAL_AMOUNT_RATIO = { min: 0.1, max: 0.9 }
const GAS_RANGE = { min: 80_000, max: 220_000 }
const APPROVAL_GAS_RANGE = { min: 70_000, max: 150_000 }
const EXCHANGE_RATE_AMOUNT = 1

const createScrvUsdScenario = ({ chainId }: { chainId: number }) => {
  const market = createMockLendMarket()
  const balances = {
    crvUSD: oneDecimal(BALANCE_RANGE.min, BALANCE_RANGE.max),
    st_crvUSD: oneDecimal(BALANCE_RANGE.min, BALANCE_RANGE.max),
  }
  const exchangeRate = oneDecimal(EXCHANGE_RATE_RANGE.min, EXCHANGE_RATE_RANGE.max)
  const convertToShares = createStub(exchangeRate)

  ;(
    [
      [CRVUSD_ADDRESS, balances.crvUSD],
      [SCRVUSD_VAULT_ADDRESS, balances.st_crvUSD],
    ] as const
  ).forEach(([tokenAddress, balance]) =>
    seedErc20BalanceForAddresses({
      chainId,
      tokenAddress,
      addresses: [TEST_ADDRESS],
      rawBalance: parseUnits(balance, CRVUSD_DECIMALS),
    }),
  )

  return {
    balances,
    exchangeRate,
    market,
    llamaApi: createMockLlamaApi(chainId, market),
    sharedStubs: { convertToShares },
  }
}

export const createScrvUsdDepositScenario = ({ chainId, approved }: { chainId: number; approved: boolean }) => {
  const { balances, exchangeRate, market, llamaApi, sharedStubs } = createScrvUsdScenario({ chainId })
  const amount = decimalMultiply(balances.crvUSD, oneDecimal(PARTIAL_AMOUNT_RATIO.min, PARTIAL_AMOUNT_RATIO.max))
  const approveInfinite = oneBool()
  const received = decimalMultiply(amount, exchangeRate)
  const depositApprove = createTransactionStub([TEST_TX_HASH])
  const depositIsApproved = approved ? createStub(approved) : createIsApprovedStub(depositApprove)
  const previewDeposit = createStub(received)
  const estimateGasDeposit = createStub(oneInt(GAS_RANGE.min, GAS_RANGE.max))
  const estimateGasDepositApprove = createStub(oneInt(APPROVAL_GAS_RANGE.min, APPROVAL_GAS_RANGE.max))
  const deposit = createTransactionStub(TEST_TX_HASH)
  const updatedBalances = {
    crvUSD: decimalMinus(balances.crvUSD, amount),
    st_crvUSD: decimalSum(balances.st_crvUSD, received),
  }
  const userBalances = cy
    .stub()
    .callsFake(() => Promise.resolve(deposit.callCount ? updatedBalances : balances)) as TestStub<
    readonly [string],
    Promise<typeof balances>
  >

  return {
    input: { amount, approveInfinite, invalidAmount: decimalSum(balances.crvUSD, '1') },
    market,
    llamaApi: {
      ...llamaApi,
      st_crvUSD: {
        ...sharedStubs,
        userBalances,
        depositIsApproved,
        depositApprove,
        previewDeposit,
        deposit,
        estimateGas: { deposit: estimateGasDeposit, depositApprove: estimateGasDepositApprove },
      },
    },
    expected: { actionInfo: { exchangeRate, received } },
    assert: scrvUsdDepositAssert({
      amount,
      approved,
      approveInfinite,
      exchangeRateAmount: EXCHANGE_RATE_AMOUNT,
      stubs: {
        ...sharedStubs,
        userBalances,
        depositIsApproved,
        depositApprove,
        previewDeposit,
        deposit,
        estimateGasDeposit,
        estimateGasDepositApprove,
      },
    }),
  }
}

export const createScrvUsdWithdrawScenario = ({ chainId, isFull }: { chainId: number; isFull: boolean }) => {
  const { balances, exchangeRate, market, llamaApi, sharedStubs } = createScrvUsdScenario({ chainId })
  const amount = isFull
    ? balances.st_crvUSD
    : decimalMultiply(balances.st_crvUSD, oneDecimal(PARTIAL_AMOUNT_RATIO.min, PARTIAL_AMOUNT_RATIO.max))
  const received = decimalDiv(amount, exchangeRate)
  const previewRedeem = createStub(received)
  const estimateGasRedeem = createStub(oneInt(GAS_RANGE.min, GAS_RANGE.max))
  const redeem = createTransactionStub(TEST_TX_HASH)
  const updatedBalances = {
    crvUSD: decimalSum(balances.crvUSD, received),
    st_crvUSD: decimalMinus(balances.st_crvUSD, amount),
  }
  const userBalances = cy
    .stub()
    .callsFake(() => Promise.resolve(redeem.callCount ? updatedBalances : balances)) as TestStub<
    readonly [string],
    Promise<typeof balances>
  >

  return {
    input: { amount, invalidAmount: decimalSum(balances.st_crvUSD, '1') },
    market,
    llamaApi: {
      ...llamaApi,
      st_crvUSD: { ...sharedStubs, userBalances, previewRedeem, redeem, estimateGas: { redeem: estimateGasRedeem } },
    },
    expected: { actionInfo: { exchangeRate, received }, remainingBalance: updatedBalances.st_crvUSD },
    assert: scrvUsdWithdrawAssert({
      amount,
      exchangeRateAmount: EXCHANGE_RATE_AMOUNT,
      stubs: { ...sharedStubs, userBalances, previewRedeem, redeem, estimateGasRedeem },
    }),
  }
}
