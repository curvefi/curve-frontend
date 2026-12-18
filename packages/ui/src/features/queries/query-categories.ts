import { QUERY_TYPES } from '@ui/features/queries/query-types'

const { user, table, chart, marketDetail, static: staticData, form, urgent } = QUERY_TYPES

/**
 * This is the final level of categorization for queries.
 * Format: 'app.feature' for app-specific queries, 'global.feature' for shared queries.
 * Individual query authors should not need to tweak timing — pick the closest type instead for consistency.
 * These categories are intentionally **specific**, the QUERY_TYPES are broad.
 */
export const QUERY_CATEGORIES = {
  // Global / shared queries
  'global.gasInfo': marketDetail,
  'global.tokenRate': marketDetail,
  'global.tokenDecimals': staticData,
  'global.tokenBalance': urgent, // keep selected-token form balances in sync with wallet changes
  'global.tokenBalances': { ...marketDetail, refetchInterval: undefined }, // disable refetch for performance in large lists
  'global.campaigns': table,
  'global.integrations': staticData,
  'global.routerApi': urgent,
  'global.snapshots': table,
  'global.networks': table, // not static, includes tvl
  'global.sanctionedAddresses': table,
  'global.no-persist': { meta: { persist: false } }, // for queries that cannot be serialized

  // Bridge
  'bridge.capacity': marketDetail,
  'bridge.cost': marketDetail,
  'bridge.user': user,

  // DEX
  'dex.appStats': marketDetail,
  'dex.pools': table,
  'dex.pool': marketDetail,
  'dex.poolParams': staticData,
  'dex.gauge': marketDetail,
  'dex.network': staticData,
  'dex.user': user,
  'dex.claims': table,
  'dex.swap': form,
  'dex.deposit': form,
  'dex.deployGauge': form,
  'dex.createPool': form,
  'stellar.transaction': { meta: { persist: false } }, // values returned by the SDK lose the built transaction, disable persistence for now

  // LlamaLend / crvUSD lending
  'llamalend.appStats': marketDetail,
  'llamalend.marketList': table,
  'llamalend.market': marketDetail,
  'llamalend.marketParams': staticData,
  'llamalend.user': user,
  'llamalend.userState': urgent, // not sure if we need such urgency if we simply invalidate properly
  'llamalend.createLoan': form,
  'llamalend.repay': form,
  'llamalend.borrowMore': form,
  'llamalend.addCollateral': form,
  'llamalend.removeCollateral': form,
  'llamalend.supply': form,
  'llamalend.collateralRewards': form,
  'llamalend.closeLoan': form,

  // DAO
  'dao.proposals': table,
  'dao.stats': marketDetail,
  'dao.gauges': table,
  // Recheck on each gauge selection because the user's crvUSD allowance may have changed.
  'dao.gaugeListing': { ...user, staleTime: 0 },
  'dao.user': user,

  // Savings (scrvUSD)
  'savings.stats': marketDetail,
  'savings.user': user,

  // Analytics
  'analytics.chart': chart,
} as const

export type QueryCategory = keyof typeof QUERY_CATEGORIES
