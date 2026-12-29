import { ethAddress, parseUnits } from 'viem'
import type { PoolTemplate } from '@curvefi/api/lib/pools'
import { oneAddress, oneDecimal } from '@cy/support/generators'
import { seedErc20BalanceForAddresses } from '@cy/support/helpers/llamalend/query-cache.helpers'
import { setGasInfo } from '@cy/support/helpers/llamalend/test-context.helpers'
import {
  createIsApprovedStub,
  createStub,
  createSyncStub,
  createTransactionStub,
  type TestStub,
} from '@cy/support/helpers/llamalend/test-stub.utils'
import { TEST_ADDRESS, TEST_TX_HASH } from '@cy/support/helpers/test-account'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import { globalLibs } from '@evm-ui/features/connect-wallet/lib/utils'
import { setTokenUsdRateQueryData } from '@evm-ui/queries/token-usd-rate.query'
import type { Decimal } from '@primitives/decimal.utils'
import { queryClient } from '@ui/features/queries/query-client'
import { decimalDiv, decimalMultiply, decimalSum } from '@ui/lib/decimal'

export const createDepositScenario = ({
  approved = true,
  seed = false,
  wrapped = false,
  delayQuote = false,
  bonus = '0',
  balanced = false,
  useMax = false,
  tokenIndex = 0,
  slippage = '0.5',
}: {
  approved?: boolean
  seed?: boolean
  wrapped?: boolean
  delayQuote?: boolean
  bonus?: Decimal
  balanced?: boolean
  useMax?: boolean
  tokenIndex?: number
  slippage?: Decimal
} = {}) => {
  const chainId = 1
  const address = oneAddress()
  const max = oneDecimal(20, 100, 2)
  const amount = useMax ? max : oneDecimal(1, 5, 2)
  const amounts: Decimal[] = balanced
    ? [decimalDiv(max, '2'), max]
    : seed
      ? [amount, decimalMultiply(amount, '2')]
      : tokenIndex === 0
        ? [amount, '0']
        : ['0', amount]
  const coins = [
    { address: oneAddress(), symbol: 'USDC', decimals: 6 },
    { address: oneAddress(), symbol: 'DAI', decimals: 18 },
  ]
  const ready = Promise.withResolvers<void>()
  if (!delayQuote) ready.resolve()
  const quote: TestStub<[Decimal[]], Promise<Decimal>> = cy.stub().callsFake(async (amounts: Decimal[]) => {
    await ready.promise
    return decimalSum(...amounts)
  })
  const seedAmounts: TestStub<[Decimal], Promise<Decimal[]>> = cy
    .stub()
    .callsFake((amount: Decimal) => Promise.resolve([amount, decimalMultiply(amount, '2')]))
  const approve = createTransactionStub([TEST_TX_HASH])
  const deposit = createTransactionStub(TEST_TX_HASH)
  const depositWrapped = createTransactionStub(TEST_TX_HASH)
  const isApproved = approved ? createStub(true) : createIsApprovedStub(approve)
  const estimateGas = createStub(180_000)
  const pool = {
    id: 'mock-deposit-pool',
    address,
    lpToken: oneAddress(),
    isPlain: !wrapped,
    isCrypto: false,
    underlyingCoinAddresses: coins.map(coin => coin.address),
    underlyingCoins: coins.map(coin => coin.symbol),
    underlyingDecimals: coins.map(coin => coin.decimals),
    wrappedCoinAddresses: coins.map(coin => coin.address),
    wrappedCoins: coins.map(coin => coin.symbol),
    wrappedDecimals: coins.map(coin => coin.decimals),
    curve: { isNoRPC: false },
    stats: {
      parameters: createStub({ lpTokenSupply: seed ? '0' : '1000' }),
      underlyingBalances: createStub(seed ? ['0', '0'] : ['100', '200']),
      wrappedBalances: createStub(seed ? ['0', '0'] : ['100', '200']),
    },
    getSeedAmounts: seedAmounts,
    depositExpected: quote,
    depositWrappedExpected: quote,
    depositBonus: createStub(bonus),
    depositWrappedBonus: createStub(bonus),
    depositIsApproved: isApproved,
    depositWrappedIsApproved: isApproved,
    depositApprove: approve,
    depositWrappedApprove: approve,
    deposit,
    depositWrapped,
    estimateGas: {
      deposit: estimateGas,
      depositWrapped: estimateGas,
      depositApprove: createStub(70_000),
      depositWrappedApprove: createStub(70_000),
    },
  } as unknown as PoolTemplate
  const curve = {
    chainId,
    signerAddress: TEST_ADDRESS,
    isNoRPC: false,
    boosting: { getUserBoosts: createStub({ [address]: null }) },
    getPool: createSyncStub(pool),
    getNetworkConstants: createSyncStub({ NATIVE_TOKEN: { address: ethAddress } }),
    getUsdRate: createStub(1),
    setCustomFeeData: createSyncStub(undefined),
  } as unknown as CurveApi
  globalLibs.set('curveApi', curve)
  coins.forEach(({ address: tokenAddress, decimals }) => {
    seedErc20BalanceForAddresses({
      chainId,
      tokenAddress,
      addresses: [TEST_ADDRESS],
      rawBalance: parseUnits(max, decimals),
      decimals,
    })
    setTokenUsdRateQueryData({ chainId, tokenAddress }, 1)
  })
  setGasInfo({ chainId })
  return {
    input: { amounts, slippage, tokenIndex },
    expected: { max },
    curve,
    pool,
    coins,
    assertQuote: () => expect(quote).to.have.been.calledWithExactly(amounts),
    assertPreSubmit: () => {
      expect(quote).to.have.been.calledWithExactly(amounts)
      expect(isApproved).to.have.been.calledWithExactly(amounts)
      expect(approve.callCount).to.equal(0)
      expect(deposit.callCount + depositWrapped.callCount).to.equal(0)
    },
    assertSubmit: () => {
      expect(wrapped ? depositWrapped : deposit).to.have.been.calledOnceWithExactly(amounts, +slippage)
      expect(wrapped ? deposit.callCount : depositWrapped.callCount).to.equal(0)
      expect(approve.callCount).to.equal(approved ? 0 : 1)
      if (!approved) expect(approve).to.have.been.calledOnceWithExactly(amounts)
    },
    assertBlocked: () => {
      expect(approve.callCount).to.equal(0)
      expect(deposit.callCount + depositWrapped.callCount).to.equal(0)
    },
    failQuote: () =>
      queryClient
        .getQueryCache()
        .find({ queryKey: [{ name: 'depositExpected', chainId, poolAddress: address, isWrapped: wrapped, amounts }] })!
        .setState({ data: undefined, status: 'error', error: new Error('Deposit quote unavailable') }),
    releaseQuote: () => ready.resolve(),
  }
}
