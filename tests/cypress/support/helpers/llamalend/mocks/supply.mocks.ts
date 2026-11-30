import { BigNumber } from 'bignumber.js'
import { type Address, getAddress, parseUnits, zeroAddress } from 'viem'
import { oneDecimal } from '@cy/support/generators'
import { CRVUSD_ADDRESS } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { decimal, decimalSum } from '@ui/lib/decimal'
import { TEST_ADDRESS } from '../mock-loan-test-data'
import {
  createMockLendMarket,
  createMockLendVault,
  type MockLendEstimateGas,
  type MockLendVault,
} from '../mock-market.helpers'
import { seedErc20BalanceForAddresses } from '../query-cache.helpers'
import { createStub, type TestStub } from '../test-stub.utils'

const seedSupplyMarketBalances = ({
  chainId,
  borrowedTokenAddress,
  vaultAddress,
  borrowedBalance,
}: {
  chainId: number
  borrowedTokenAddress: Address
  vaultAddress: Address
  borrowedBalance: Decimal
}) => {
  seedErc20BalanceForAddresses({
    chainId,
    tokenAddress: getAddress(borrowedTokenAddress),
    addresses: [TEST_ADDRESS],
    rawBalance: parseUnits(borrowedBalance, 18),
  })
  seedErc20BalanceForAddresses({
    chainId,
    tokenAddress: vaultAddress,
    addresses: [TEST_ADDRESS],
    rawBalance: 10n ** 22n,
  })
}

const SUPPLY_MARKET_ID = 'one-way-market-7'
const SUPPLY_MARKET_ADDRESSES = {
  controller: '0x98Fc283d6636f6DCFf5a817A00Ac69A3ADd96907',
  vault: '0x1111111111111111111111111111111111111111',
  gauge: '0x2222222222222222222222222222222222222222',
  borrowed: CRVUSD_ADDRESS,
  collateral: '0x9D39A5DE30e57443BfF2A8307A4256c8797A3497',
} as const

const createSupplyRates = (lendApy: Decimal) => ({
  borrowApr: '0.0825',
  borrowApy: '0.0841',
  lendApr: lendApy,
  lendApy,
})

const ASSETS_PER_SHARE = '1.5'
const ONE_SHARE_WEI = '0.000000000000000001'

// A fractional share price and an odd wei balance expose rounding when Max is converted back to shares.
export const oneSupplyShareBalance = () => decimalSum(oneDecimal(20, 100, 2), ONE_SHARE_WEI)

export const supplyAssets = (shares: Decimal) =>
  decimal(new BigNumber(shares).times(ASSETS_PER_SHARE).decimalPlaces(18, BigNumber.ROUND_DOWN))!

export const supplyShares = (assets: Decimal) =>
  decimal(new BigNumber(assets).div(ASSETS_PER_SHARE).decimalPlaces(18, BigNumber.ROUND_DOWN))!

export const createSupplyConversions = () => ({
  convertToAssets: cy.stub().callsFake((shares: Decimal) => Promise.resolve(supplyAssets(shares))) as TestStub<
    readonly [Decimal],
    Promise<Decimal>
  >,
  convertToShares: cy.stub().callsFake((assets: Decimal) => Promise.resolve(supplyShares(assets))) as TestStub<
    readonly [Decimal],
    Promise<Decimal>
  >,
})

export const createBaseSupplyMarket = ({
  chainId,
  walletBalances,
  vaultOverrides,
  currentApy,
  futureApy,
  hasGauge = true,
  controller = SUPPLY_MARKET_ADDRESSES.controller,
  borrowedBalance = oneDecimal(100, 10000, 2),
}: {
  chainId: number
  walletBalances: { collateral: Decimal; borrowed: Decimal; vaultShares: Decimal; gauge: Decimal }
  vaultOverrides: Partial<Omit<MockLendVault, 'estimateGas'>> & { estimateGas?: Partial<MockLendEstimateGas> }
  currentApy: Decimal
  futureApy: Decimal
  hasGauge?: boolean
  controller?: Address
  borrowedBalance?: Decimal
}) => {
  const statsRates = createStub(createSupplyRates(currentApy))
  const statsFutureRates = createStub(createSupplyRates(futureApy))
  const walletBalancesStub = createStub(walletBalances)
  const defaultVault = createMockLendVault()
  const { estimateGas: estimateGasOverrides, ...otherVaultOverrides } = vaultOverrides
  const convertToAssets = otherVaultOverrides.convertToAssets ?? defaultVault.convertToAssets
  const convertToShares = otherVaultOverrides.convertToShares ?? defaultVault.convertToShares

  seedSupplyMarketBalances({
    chainId,
    borrowedTokenAddress: SUPPLY_MARKET_ADDRESSES.borrowed,
    vaultAddress: SUPPLY_MARKET_ADDRESSES.vault,
    borrowedBalance,
  })

  const market = createMockLendMarket({
    id: SUPPLY_MARKET_ID,
    collateral_token: {
      // todo: symbol should be coming from test market list
      symbol: 'sUSDe',
      address: SUPPLY_MARKET_ADDRESSES.collateral,
      decimals: 18,
    },
    borrowed_token: { symbol: 'crvUSD', address: SUPPLY_MARKET_ADDRESSES.borrowed, decimals: 18 },
    addresses: { ...SUPPLY_MARKET_ADDRESSES, controller, ...(!hasGauge && { gauge: zeroAddress }) },
    stats: { rates: statsRates, futureRates: statsFutureRates },
    wallet: { balances: walletBalancesStub },
    userPosition: { userBoost: createStub('1') },
    vault: {
      ...defaultVault,
      rewardsApr: createStub([]),
      crvApr: createStub([0, 0]),
      ...otherVaultOverrides,
      convertToAssets,
      convertToShares,
      estimateGas: { ...defaultVault.estimateGas, ...estimateGasOverrides },
    },
  })

  return {
    market,
    sharedStubs: { statsRates, statsFutureRates, walletBalances: walletBalancesStub, convertToAssets, convertToShares },
  }
}
