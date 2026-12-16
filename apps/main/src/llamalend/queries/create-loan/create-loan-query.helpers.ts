import { getMarket, hasZapV0, hasZapV2, isLendMarket } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'

/**
 * Determines the appropriate create loan implementation based on market type and leverage settings.
 *
 * For leveraged operations:
 * - Markets with ZapV2 leverage: 'zapV2' using `market.leverageZapV2`
 * - Static legacy Mint markets: 'zapV0' using `market.leverage`
 *
 * For non-leveraged operations:
 * - 'unleveraged' using `market` directly
 */
export function getCreateLoanImplementation(marketId: string | MarketTemplate, leverageEnabled: boolean) {
  const market = getMarket(marketId)
  const unsupported = (): never => {
    throw new Error(`Leveraged create loan is not supported for market ${market.id}`)
  }
  return isLendMarket(market)
    ? leverageEnabled
      ? hasZapV2(market)
        ? (['zapV2', market.leverageZapV2] as const)
        : unsupported()
      : (['unleveraged', market.loan] as const)
    : leverageEnabled
      ? hasZapV2(market)
        ? (['zapV2', market.leverageZapV2] as const)
        : hasZapV0(market)
          ? (['zapV0', market.leverage] as const)
          : unsupported()
      : (['unleveraged', market] as const)
}
