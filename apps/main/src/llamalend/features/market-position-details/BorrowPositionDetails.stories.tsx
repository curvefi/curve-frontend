import { WagmiProvider, useConnection } from 'wagmi'
import { MarketContext, createMarketContextValue } from '@/llamalend/features/market-context'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { getMarketOraclePriceBandOptions } from '@/llamalend/queries/market/market-oracle-price-band.query'
import { getMarketOraclePriceOptions } from '@/llamalend/queries/market/market-oracle-price.query'
import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { getUserBandsOptions } from '@/llamalend/queries/user/user-bands.query'
import { getUserCurrentLeverageOptions } from '@/llamalend/queries/user/user-current-leverage.query'
import { getUserDiscountsOptions } from '@/llamalend/queries/user/user-discounts.query'
import { getUserHealthOptions } from '@/llamalend/queries/user/user-health.query'
import { getLoanExistsOptions } from '@/llamalend/queries/user/user-loan-exists.query'
import { getUserPricesOptions } from '@/llamalend/queries/user/user-prices.query'
import { getUserStateOptions } from '@/llamalend/queries/user/user-state.query'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { createImpersonationConfig } from '@evm-ui/features/connect-wallet/impersonation/impersonation-config.ts'
import { getTokenUsdRateQueryOptions } from '@evm-ui/queries/token-usd-rate.query'
import { MarketType } from '@evm-ui/types/market'
import { CRVUSD_ADDRESS } from '@evm-ui/utils'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { DEFAULT_DECIMALS } from '@primitives/objects.utils'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { TestQueryProvider } from '@ui/features/queries/test-query.provider.test'
import { constQ, type Range } from '@ui/features/queries/util'
import { ReleaseChannel } from '@ui/lib/env'
import { BorrowPositionDetails } from './BorrowPositionDetails'

const baseProps = {
  userBandsCollateralValue: 110.7,
  aboveBandsCollateralValue: 12.3,
  totalDebt: 100,
  loanDiscount: 9,
  liquidationDiscount: 6,
  userPrices: [`0.80`, `0.90`] as Range<Decimal>,
  borrow: 0,
  oraclePrice: 1,
}

const wagmiConfig = createImpersonationConfig()
const userBands = [69, 118] as Range<number>
const COLLATERAL_SYMBOL = 'sUSDe'
const COLLATERAL_ADDRESS = '0x9d39a5de30e57443bff2a8307a4256c8797a3497' as Address
const BORROW_SYMBOL = 'crvUSD'
const BORROW_ADDRESS = CRVUSD_ADDRESS

const getHealthValues = ({
  aboveBandsCollateralValue,
  liquidationDiscount,
  totalDebt,
  userBandsCollateralValue,
}: Pick<
  typeof baseProps,
  'aboveBandsCollateralValue' | 'liquidationDiscount' | 'totalDebt' | 'userBandsCollateralValue'
>) => {
  const healthNotFull = ((userBandsCollateralValue * (1 - liquidationDiscount / 100)) / totalDebt - 1) * 100

  return { healthNotFull, healthFull: healthNotFull + (aboveBandsCollateralValue / totalDebt) * 100 }
}

const BorrowPositionDetailsStory = ({
  userBandsCollateralValue,
  aboveBandsCollateralValue,
  totalDebt,
  loanDiscount,
  liquidationDiscount,
  borrow,
  oraclePrice,
  userPrices,
}: typeof baseProps) => {
  const { address } = useConnection()
  if (!address) return null

  const params = { chainId: 1, marketId: 'one-way-market-7', userAddress: address }
  const { healthFull, healthNotFull } = getHealthValues({
    aboveBandsCollateralValue,
    liquidationDiscount,
    totalDebt,
    userBandsCollateralValue,
  })
  const collateral = (userBandsCollateralValue + aboveBandsCollateralValue - borrow) / oraclePrice
  const oraclePriceBand =
    oraclePrice > +userPrices[1] ? userBands[0] - 3 : oraclePrice < +userPrices[0] ? userBands[1] + 1 : userBands[0]

  return (
    <MarketContext
      value={{
        ...createMarketContextValue({
          chainId: params.chainId as IChainId,
          blockchainId: 'ethereum',
          marketQuery: constQ<MarketTemplate | undefined>(undefined),
          apiMarket: constQ<LlamaMarket | undefined>(undefined),
          marketType: MarketType.Mint,
          api: null,
          releaseChannel: ReleaseChannel.Beta,
          tokens: undefined,
        }),
        marketId: params.marketId,
        tokens: {
          collateralToken: { address: COLLATERAL_ADDRESS, symbol: COLLATERAL_SYMBOL, decimals: DEFAULT_DECIMALS },
          borrowToken: { symbol: BORROW_SYMBOL, address: BORROW_ADDRESS, decimals: DEFAULT_DECIMALS },
        },
      }}
    >
      <TestQueryProvider
        data={[
          [getMarketOraclePriceBandOptions(params), oraclePriceBand],
          [getUserCurrentLeverageOptions(params), '1'],
          [getUserBandsOptions(params), userBands],
          [getLoanExistsOptions(params), true],
          [getUserPricesOptions({ ...params, loanExists: true }), userPrices],
          [getUserHealthOptions({ ...params, isFull: true }), `${healthFull}`],
          [getUserHealthOptions({ ...params, isFull: false }), `${healthNotFull}`],
          [
            getUserDiscountsOptions(params),
            { loanDiscount: `${loanDiscount}`, liquidationDiscount: `${liquidationDiscount}` },
          ],
          [getMarketOraclePriceOptions(params), `${oraclePrice}`],
          [getTokenUsdRateQueryOptions({ ...params, tokenAddress: BORROW_ADDRESS }), 1],
          [
            getUserStateOptions(params),
            { collateral: `${collateral}`, convertedBorrowed: `${borrow}`, debt: `${totalDebt}` },
          ],
        ]}
      >
        <BorrowPositionDetails />
      </TestQueryProvider>
    </MarketContext>
  )
}

const meta: Meta<typeof BorrowPositionDetailsStory> = {
  title: 'Llamalend/Features/BorrowPositionDetails',
  component: BorrowPositionDetailsStory,
  decorators: [
    Story => (
      <WagmiProvider config={wagmiConfig}>
        <Story />
      </WagmiProvider>
    ),
  ],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Composite component showing a borrow position: health, liquidation buffer ' +
          'and key position metrics (distance to range, leverage, carry APR, equity, PNL; collateral value, ' +
          'total debt, LTV and bands under "More details"). ' +
          'With the new health they share one grid with the position status as a badge under Health, ' +
          'with the legacy health it shows with a bar above the grid and the status as an alert banner.',
      },
    },
  },
  argTypes: {
    userBandsCollateralValue: { control: { type: 'number', min: 0, step: 0.1 } },
    aboveBandsCollateralValue: { control: { type: 'number', min: 0, step: 0.1 } },
    totalDebt: { control: { type: 'number', min: 0.1, step: 0.1 } },
    loanDiscount: { control: { type: 'number', min: 0, max: 100, step: 0.1 } },
    liquidationDiscount: { control: { type: 'number', min: 0, max: 100, step: 0.1 } },
    borrow: { control: { type: 'number', min: 0, step: 0.1 } },
    oraclePrice: { control: { type: 'number', min: 0.01, step: 0.01 } },
  },
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof BorrowPositionDetailsStory>

export const Healthy: Story = {
  args: baseProps,
  parameters: {
    docs: { description: { story: 'Position above the liquidation range with a positive above-band cushion.' } },
  },
}

export const SoftLiquidation: Story = {
  args: { ...baseProps, userBandsCollateralValue: 108.5, aboveBandsCollateralValue: 0, oraclePrice: 0.85, borrow: 15 },
  parameters: {
    docs: { description: { story: 'Position in liquidation protection with collateral being converted.' } },
  },
}

export const FullyConverted: Story = {
  args: { ...baseProps, userBandsCollateralValue: 108, aboveBandsCollateralValue: 0, oraclePrice: 0.75, borrow: 108 },
  parameters: { docs: { description: { story: 'Collateral fully converted to crvUSD below the liquidation range.' } } },
}

export const IncompleteConversion: Story = {
  args: { ...baseProps, userBandsCollateralValue: 107.5, aboveBandsCollateralValue: 0, oraclePrice: 0.75, borrow: 100 },
  parameters: { docs: { description: { story: 'Price below the range with collateral not fully converted.' } } },
}

export const HardLiquidation: Story = {
  args: {
    ...baseProps,
    userBandsCollateralValue: 106.38,
    aboveBandsCollateralValue: 0,
    oraclePrice: 0.75,
    borrow: 106.38,
  },
  parameters: {
    docs: {
      description: { story: 'Discounted recoverable value has fallen just below debt, so full liquidation can occur.' },
    },
  },
}
