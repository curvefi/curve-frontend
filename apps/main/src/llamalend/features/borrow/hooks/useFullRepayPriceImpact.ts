import { useMarketContext } from '@/llamalend/features/market-context'
import { usePriceImpact } from '@/llamalend/hooks/usePriceImpact'
import { useRouterApi } from '@evm-ui/queries/router-api/query'
import { getBestRoute } from '@evm-ui/queries/router-api/utils'
import type { Address } from '@primitives/address.utils'
import { toArray } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { isExternalRouteProvider } from '@primitives/router.utils'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { useThirdPartyRoutesConsent } from '@ui/features/storage/useLocalStorage'
import { toWei } from '@ui/lib/decimal'

/** Quotes selling all projected collateral for the debt token while opening a leveraged loan. */
export function useFullRepayPriceImpact({
  leverageEnabled,
  slippage,
  userAddress,
  totalCollateral,
}: {
  leverageEnabled: boolean
  slippage: Decimal
  userAddress: Address | undefined
  totalCollateral: QueryProp<Decimal>
}) {
  const { chainId, tokens, zapAddress, controllerAddress, ammAddress, allowedRouteProviders } = useMarketContext()
  const { borrowToken, collateralToken } = tokens
  const [thirdPartyEnabled] = useThirdPartyRoutesConsent()
  const routes = useRouterApi(
    {
      chainId,
      tokenIn: collateralToken?.address,
      tokenOut: borrowToken?.address,
      amountIn: mapQuery(totalCollateral, amount => collateralToken && toWei(amount, collateralToken.decimals)),
      blacklist: mapQuery(ammAddress, toArray),
      controllerAddress,
      zapAddress,
      userAddress,
      slippage,
      router: allowedRouteProviders?.filter(provider => thirdPartyEnabled || !isExternalRouteProvider(provider)),
    },
    leverageEnabled && !!zapAddress,
  )
  const selectedRoute = mapQuery(routes, rs => getBestRoute(rs) ?? null)
  return usePriceImpact({ chainId, selectedRoute, tokenIn: collateralToken, tokenOut: borrowToken }, routes.isEnabled)
}
