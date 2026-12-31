import type { MarketQuery, MarketParams } from '@evm-ui/queries/query-types'
import { marketIdValidationSuite } from '@evm-ui/queries/validation/market-id-validation'
import { MarketVersion } from '@evm-ui/types/market'
import { queryFactory } from '@ui/features/queries/factory'
import { decimal } from '@ui/lib/decimal'
import { getLendMarketVersion, getMarket, isMintMarket } from '../../llama.utils'
import { convertRates } from '../../rates.utils'

export const { useQuery: useMarketParameters } = queryFactory({
  queryKey: ({ chainId, marketId }: MarketParams) => ({ name: 'parameters', chainId, marketId }) as const,
  queryFn: async ({ marketId }: MarketQuery) => {
    const market = getMarket(marketId)
    if (isMintMarket(market)) {
      const { admin_fee, fee, future_rates, liquidation_discount, loan_discount, rates } =
        await market.stats.parameters()
      return {
        fee: decimal(fee),
        admin_fee: decimal(admin_fee),
        isInterestAdminFee: false,
        rates: convertRates(rates),
        future_rates: convertRates(future_rates),
        liquidation_discount: decimal(liquidation_discount),
        loan_discount: decimal(loan_discount),
        A: market.A,
      }
    }
    const [{ admin_fee, base_price, fee, liquidation_discount, loan_discount }, a, adminPercentage] = await Promise.all(
      [market.stats.parameters(), market.prices.A(), market.stats.adminPercentage()],
    )
    // v2 markets take a share of the interest. v1 markets only have an AMM admin fee, set to 0: lenders get all the interest
    const isInterestAdminFee = getLendMarketVersion(market) === MarketVersion.v2
    return {
      fee: decimal(fee),
      admin_fee: decimal(isInterestAdminFee ? adminPercentage : admin_fee),
      isInterestAdminFee,
      liquidation_discount: decimal(liquidation_discount),
      loan_discount: decimal(loan_discount),
      base_price: decimal(base_price),
      A: Number(a),
    }
  },
  category: 'llamalend.marketParams',
  validationSuite: marketIdValidationSuite,
})
