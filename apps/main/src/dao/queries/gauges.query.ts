import { getGauges as getPricesGauges, type Gauge } from '@curvefi/prices-api/gauge'
import { useLendingVault } from '@evm-ui/queries/lending-vaults.query'
import { dexPages, lendPages } from '@evm-ui/shared/routes'
import { shortenAddress } from '@evm-ui/utils'
import { fromEntries, maybe } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export type GaugeFormattedData = Omit<Gauge, 'weight'> & { title: string; platform: string; weight: number }

export type GaugeMapper = Record<string, GaugeFormattedData>

/** A lending market gauge. Prices also gives a market to some Fundraising and LMCallback gauges, which are not lending. */
export const isLendingGauge = (gauge: Pick<GaugeFormattedData, 'market' | 'type'> | undefined) =>
  !!gauge?.market && !['Fundraising', 'LMCallback'].includes(gauge.type)

/**
 * Prices omits getAllGauges deposit URLs; resolve lending lp_token vault addresses to controllers via lending markets.
 * Prices also labels some pool-backed gauges Fundraising; use their pool metadata to preserve deposit links.
 */
export const useGaugeDepositUrl = (gauge: GaugeFormattedData | undefined) => {
  const { data: market } = useLendingVault(
    { blockchainId: gauge?.market?.chain, vaultAddress: gauge?.lpToken },
    isLendingGauge(gauge),
  )
  return (
    maybe(gauge?.pool, ({ chain, address }) => dexPages.pool({ blockchainId: chain, poolAddress: address })) ??
    maybe(market, ({ chain, controller }) => lendPages.vault({ blockchainId: chain, marketId: controller }))
  )
}

const formatGaugeTitle = (poolName: string | undefined, marketName: string | undefined, address: string): string => {
  if (poolName) {
    return (poolName.split(': ')[1] || poolName)
      .replace(/curve\.fi/i, '')
      .replace(/\(FRAXBP\)/i, '')
      .trim()
  }
  return marketName ?? shortenAddress(address) ?? ''
}

export const {
  useQuery: useGauges,
  getQueryData: getGauges,
  refetchQuery: refetchGauges,
} = queryFactory({
  queryKey: () => ({ name: 'gauges', version: 4 }) as const,
  queryFn: async () => {
    const gauges = await getPricesGauges()

    return fromEntries(
      gauges.map(gauge => [
        gauge.effectiveAddress?.toLowerCase() ?? gauge.address.toLowerCase(),
        {
          // effectiveAddress is the sidechain gauge address
          ...gauge,
          platform: gauge.market ? 'Lend' : gauge.pool ? 'AMM' : '',
          title: formatGaugeTitle(gauge.pool?.name, gauge.market?.name, gauge.address),
          weight: Number(gauge.weight),
          weightRelative: gauge.weightRelative * 100,
          weightRelativeDelta7d: maybe(gauge.weightRelativeDelta7d, data => data * 100),
          weightRelativeDelta60d: maybe(gauge.weightRelativeDelta60d, data => data * 100),
        },
      ]),
    )
  },
  category: 'dao.gauges',
  validationSuite: EmptyValidationSuite,
})
