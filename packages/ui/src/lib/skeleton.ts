import { formatNumber } from '@primitives/number.utils'

export const PLACEHOLDERS = {
  amount: 0.00001,
  usd: 0.001,
  usdNotional: formatNumber(0.001, 'usd.notional'),
  pageTitle: 'Page header',
  pageSubtitle: 'Page subtitle',
  chartTitle: 'Chart title',
  tokenPair: 'crvUSD/BTC',
  tokenSymbol: 'crvUSD',
  inputLabel: 'Deposit',
  tabLabel: 'Deposit',
  routeProvider: 'Curve',
} as const
