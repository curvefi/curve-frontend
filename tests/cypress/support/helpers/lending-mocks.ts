import { getAddress } from 'viem'
import { LEND_V1_DEPRECATION_DATE } from '@/llamalend/constants'
import type { GetMarketsResponse } from '@curvefi/prices-api/llamalend'
import { MAX_USD_VALUE, oneAddress, oneDate, oneFloat, oneInt, oneOf, onePrice } from '@cy/support/generators'
import { oneToken } from '@cy/support/helpers/tokens'
import { DEFAULT_DECIMALS, fromEntries, range } from '@primitives/objects.utils'

const LendingChains = ['ethereum', 'fraxtal', 'arbitrum'] as const
export type Chain = (typeof LendingChains)[number]

// keep the general pool TVL below the special HighTVL row to guarantee ordering in tests
const oneTvl = () => oneFloat(MAX_USD_VALUE)

const oneApiToken = (token: ReturnType<typeof oneToken>) => ({
  symbol: token.symbol,
  address: token.address,
  decimals: DEFAULT_DECIMALS,
  rebasing_yield: null,
  rebasing_yield_apr: null,
  lp_coins: null,
})

const oneLendingPool = (
  blockchainId: Chain,
  {
    utilization = oneFloat(0, 0.99),
    tvl = oneTvl(),
    liquidityUsd = Math.max(0, oneFloat(0, tvl)), // portion of TVL represented by (assets - debt)
  }: { utilization?: number; tvl?: number; liquidityUsd?: number },
): GetMarketsResponse['data'][number] => {
  const collateral = oneToken(blockchainId)
  const borrowed = oneToken(blockchainId)
  const borrowedPrice = borrowed.usdPrice ?? onePrice()
  const collateralPrice = collateral.usdPrice ?? onePrice()
  const totalAssetsUsd = liquidityUsd / (1 - utilization)
  const totalDebtUsd = totalAssetsUsd * utilization
  // Vault assets and debt are both denominated in the borrowed token.
  const totalAssets = totalAssetsUsd / borrowedPrice
  const totalDebt = totalDebtUsd / borrowedPrice
  const minBand = oneInt()
  const minted = onePrice()
  const redeemed = onePrice(minted)
  const remainderUsd = Math.max(tvl - liquidityUsd, 0) // portion of TVL not covered by liquidity
  const collateralBalanceUsd = remainderUsd === 0 ? 0 : oneFloat(0, remainderUsd)
  const borrowedBalanceUsd = remainderUsd - collateralBalanceUsd
  const collateralBalance = collateralBalanceUsd / collateralPrice
  const borrowedBalance = borrowedBalanceUsd / borrowedPrice
  const version = oneOf(1, 2)
  const createdAt = oneDate({
    // v1 markets must be created before deprecation, v2 markets must be created after v1 deprecation
    minDate: { 1: new Date(2020), 2: LEND_V1_DEPRECATION_DATE }[version],
    maxDate: { 1: LEND_V1_DEPRECATION_DATE, 2: new Date() }[version],
  })
  return {
    name: [collateral.symbol, borrowed.symbol].join('-'),
    version,
    controller: oneAddress(),
    vault: oneAddress(),
    gauge_address: oneOf(null, oneAddress()),
    borrow_gauge_address: oneOf(null, oneAddress()),
    llamma: oneAddress(),
    policy: oneAddress(),
    oracle: oneAddress(),
    oracle_pools: oneOf([], [oneAddress()]),
    rate: oneFloat(),
    borrow_total_apy: oneFloat(),
    borrow_apr: oneFloat(),
    borrow_total_apr: oneFloat(),
    lend_apy: oneFloat(),
    lend_apr: oneFloat(),
    lend_apr_crv_0_boost: oneFloat(),
    lend_apr_crv_max_boost: oneFloat(),
    n_loans: oneInt(),
    amm_a: oneInt(1),
    price_oracle: onePrice(),
    amm_price: onePrice(),
    base_price: onePrice(),
    total_debt: totalDebt,
    total_assets: totalAssets,
    total_debt_usd: totalDebtUsd,
    total_assets_usd: totalAssetsUsd,
    minted,
    redeemed,
    minted_usd: minted * borrowedPrice,
    redeemed_usd: redeemed * borrowedPrice,
    loan_discount: oneFloat(1e18),
    liquidation_discount: oneFloat(1e18),
    leverage: oneFloat(),
    max_equity_leverage: oneFloat(),
    min_band: minBand,
    max_band: oneInt(minBand),
    collateral_balance: collateralBalance,
    borrowed_balance: borrowedBalance,
    collateral_balance_usd: collateralBalanceUsd,
    borrowed_balance_usd: borrowedBalanceUsd,
    collateral_token: oneApiToken(collateral),
    borrowed_token: oneApiToken(borrowed),
    extra_reward_apr: [],
    created_at: createdAt.getTime() / 1000,
    max_ltv: oneFloat(60, 110), // between 60% and 110%
    collateral_apr_crv: oneOf(null, 0, oneFloat(40)),
    collateral_apr_base: oneOf(null, 0, oneFloat(5)),
    admin_fee: 100000000000000000,
  }
}

export const HIGH_TVL_ADDRESS = '0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' as const
export const HIGH_UTILIZATION_ADDRESS = '0xBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' as const
export const SUPPLY_GAUGE_ADDRESS = '0x1111111111111111111111111111111111111111' as const
export const BORROW_GAUGE_ADDRESS = '0x2222222222222222222222222222222222222222' as const
const REWARDS_TEST_ADDRESS = getAddress('0xCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')

function oneLendingVaultResponse(blockchainId: Chain): GetMarketsResponse {
  const count = oneInt(15, 20)
  const data = [
    ...range(count).map(index => oneLendingPool(blockchainId, { utilization: index / count, tvl: oneTvl() })),
    ...(blockchainId == 'ethereum'
      ? ([
          {
            // fixed vault address to test campaign rewards
            ...oneLendingPool(blockchainId, { utilization: oneFloat(0.98) }),
            vault: REWARDS_TEST_ADDRESS,
            extra_reward_apr: [{ address: oneAddress(), symbol: 'RWD', apr: 0.5 }],
          },
          {
            // largest TVL and liquidity to test the sorting
            ...oneLendingPool(blockchainId, {
              utilization: oneFloat(0.4, 0.8),
              tvl: MAX_USD_VALUE * 2,
              liquidityUsd: MAX_USD_VALUE * 1.5,
            }),
            address: HIGH_TVL_ADDRESS,
            vault: HIGH_TVL_ADDRESS,
            controller: HIGH_TVL_ADDRESS,
            gauge_address: SUPPLY_GAUGE_ADDRESS,
          },
          {
            // 99% utilization to test the sorting and slider filter
            ...oneLendingPool(blockchainId, { utilization: 0.99 }),
            extra_reward_apr: [{ address: oneAddress(), symbol: 'RWD', apr: 0.5 }],
            address: HIGH_UTILIZATION_ADDRESS,
            vault: HIGH_UTILIZATION_ADDRESS,
            controller: HIGH_UTILIZATION_ADDRESS,
            borrow_gauge_address: BORROW_GAUGE_ADDRESS,
          },
        ] as GetMarketsResponse['data'])
      : []),
  ]
  return { count: data.length, data }
}

export const createLendingVaultChainsResponse = (): Record<Chain, GetMarketsResponse> =>
  fromEntries(LendingChains.map(chain => [chain, oneLendingVaultResponse(chain)]))

export const mockLendingVaults = (chains: Record<Chain, GetMarketsResponse>) =>
  cy.intercept('https://prices.curve.finance/v1/lending/markets', { body: { chains } })

const HOUR = 60 * 60 * 1000
export const mockLendingSnapshots = (chain = oneOf(...LendingChains)) =>
  cy.intercept('https://prices.curve.finance/v1/lending/markets/*/*/snapshots*', {
    body: {
      chain,
      data: range(84).map(i => {
        const collateral = oneToken(chain)
        const borrowed = oneToken(chain)
        const collateralPrice = collateral.usdPrice ?? onePrice()
        const borrowedPrice = borrowed.usdPrice ?? onePrice()
        const totalDebt = i + 1
        const totalAssets = totalDebt + 10
        const minted = i
        const redeemed = i / 2
        const minBand = i

        return {
          rate: i / 100,
          borrow_apy: i / 2, // increasing APY, graph should be green
          borrow_apr: i / 2, // increasing APR, graph should be green
          borrow_total_apy: i / 2 - 1,
          borrow_total_apr: i / 2 - 1,
          lend_apy: 2 / (i + 1), // decreasing APY, graph should be red
          lend_apr: 2 / (i + 1),
          lend_apr_crv_0_boost: 0,
          lend_apr_crv_max_boost: 0,
          liquidation_discount: 0.04,
          loan_discount: 0.02,
          n_loans: i,
          price_oracle: collateralPrice,
          amm_price: collateralPrice,
          base_price: borrowedPrice,
          total_debt: totalDebt,
          total_debt_usd: totalDebt * borrowedPrice,
          total_assets: totalAssets,
          total_assets_usd: totalAssets * borrowedPrice,
          minted,
          redeemed,
          minted_usd: minted * borrowedPrice,
          redeemed_usd: redeemed * borrowedPrice,
          min_band: minBand,
          max_band: minBand + 10,
          collateral_balance: totalAssets / collateralPrice,
          collateral_balance_usd: totalAssets,
          borrowed_balance: totalDebt / borrowedPrice,
          borrowed_balance_usd: totalDebt,
          amm_a: 100,
          sum_debt_squared: totalDebt * totalDebt,
          timestamp: new Date(Date.UTC(2024, 11, 24) - i * 4 * HOUR).toISOString(), // 4h intervals
          extra_rewards_apr: [],
          collateral_token: { ...oneApiToken(collateral), rebasing_yield: 5, rebasing_yield_apr: 5 },
          borrowed_token: oneApiToken(borrowed),
          max_ltv: 75,
          collateral_apr_crv: oneOf(null, 0, oneFloat(40)),
          collateral_apr_base: oneOf(null, 0, oneFloat(5)),
        }
      }),
    },
  })

/** Mock Merkl API to provide campaign rewards for the REWARDS_TEST_ADDRESS vault used in tests */
export const mockMerklCampaigns = () =>
  cy.intercept('/api/merkl/v1/opportunities*', {
    body: [
      {
        type: 'POOL',
        identifier: 'test-campaign',
        name: 'Test Rewards Campaign',
        description: 'Test campaign for Cypress',
        howToSteps: ['Step 1'],
        apr: 0.1,
        explorerAddress: REWARDS_TEST_ADDRESS,
        tags: ['curve'],
        chain: { id: 1, name: 'Ethereum' },
        rewardsRecord: {
          breakdowns: [
            {
              token: { chainId: 1, address: oneAddress(), symbol: 'RWD', icon: 'https://example.com/icon.png' },
              value: 100,
            },
          ],
        },
      },
    ],
  })
