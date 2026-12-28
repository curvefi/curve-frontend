import type { Address, Hex } from './address.utils'
import type { Decimal } from './decimal.utils'

export const RouteProviders = ['curve', 'curve-solver', 'enso', '0x'] as const
export type RouteProvider = (typeof RouteProviders)[number]

/** External route providers are subject to router fees. */
export const ExternalRouteProviders = ['enso', '0x'] as const satisfies readonly RouteProvider[]
export type ExternalRouteProvider = (typeof ExternalRouteProviders)[number]
export const isExternalRouteProvider = (router: RouteProvider): router is ExternalRouteProvider =>
  (ExternalRouteProviders as readonly RouteProvider[]).includes(router)

/**
 * `unavailable`: the provider is disabled, e.g. it does not exist on this chain. `locked`: a third-party route the user
 * has not opted into. Only `selectable` routes can be selected, by the user or automatically.
 */
export type RouteInteractivity = 'selectable' | 'locked' | 'unavailable'

export const getRouteInteractivity = (
  router: RouteProvider,
  enabled: boolean,
  isThirdPartyEnabled: boolean,
): RouteInteractivity =>
  enabled ? (isExternalRouteProvider(router) && !isThirdPartyEnabled ? 'locked' : 'selectable') : 'unavailable'

export type RouteStep = {
  name: string
  tokenIn: [Address]
  tokenOut: [Address]
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- Existing violation before enabling this rule.
  protocol: 'curve' | string
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- Existing violation before enabling this rule.
  action: 'swap' | string
  args?: Record<string, unknown>
  chainId: number
}

export type TransactionData = { data: Hex; to: Address; from: Address; value: Decimal }

export type RouterRouteResponse = {
  router: RouteProvider
  routerFeePercentage: Decimal
  amountIn: [Decimal]
  amountOut: [Decimal]
  gas: Decimal | [Decimal, Decimal] | null
  priceImpact: number | null
  createdAt: number
  warnings: ('high-slippage' | 'low-exchange-rate')[]
  route?: RouteStep[]
  isStableswapRoute?: boolean
  tx?: TransactionData
}
