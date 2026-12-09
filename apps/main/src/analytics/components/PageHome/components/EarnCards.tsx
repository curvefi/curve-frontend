import { useMemo } from 'react'
import { LinkListCard } from '@/analytics/features/charts/components/LinkListCard'
import { useLlamaMarkets } from '@/llamalend/queries/market-list/llama-markets'
import { useScrvUsdStatistics } from '@/llamalend/queries/scrvusd-statistics.query'
import { crvUsdPages, dexPages } from '@evm-ui/shared/routes'
import { MarketType } from '@evm-ui/types/market'
import { formatNumber } from '@primitives/number.utils'
import type { Nullish } from '@primitives/objects.utils'
import { t } from '@ui/lib/i18n'
import { ECOSYSTEM_PROTOCOLS, useEcosystemProtocols } from '../queries/useEcosystemProtocols.query'
import { useTopPoolYields } from '../queries/useTopPoolYields.query'

const ETHEREUM = { blockchainId: 'ethereum' }
const MIN_LIQUIDITY_USD = 100_000
const COUNT = 5

const apy = (value: number | Nullish) => formatNumber(value, 'percent.value')
const usd = (value: number | Nullish) => formatNumber(value, 'usd.notional')

/** Highest base APY pools across chains; base APY is paid by trading fees, before CRV and incentives. */
export function EarnDexCard() {
  const { data, isLoading } = useTopPoolYields({})
  return (
    <LinkListCard
      title={t`Where to earn now: pools`}
      loading={isLoading}
      rows={(data ?? []).map(pool => ({
        key: `${pool.blockchainId}-${pool.address}`,
        title: pool.name,
        subtitle: t`${pool.blockchainId} · TVL ${usd(pool.tvlUsd)}`,
        value: apy(pool.baseWeeklyApr),
        href: dexPages.pool({ blockchainId: pool.blockchainId, poolAddress: pool.address }),
      }))}
    />
  )
}

/** Best supply rates on LlamaLend plus scrvUSD, the savings rate for holding crvUSD. */
export function EarnLlamalendCard() {
  const { data, isLoading } = useLlamaMarkets({ userAddress: undefined, enableDeprecatedMarkets: false })
  const scrvUsd = useScrvUsdStatistics({})
  const rows = useMemo(
    () => [
      {
        key: 'scrvusd',
        title: t`scrvUSD savings`,
        subtitle: t`Deposit crvUSD, earn from crvUSD borrowers`,
        value: apy(scrvUsd.data?.apyProjected),
        href: crvUsdPages.crvUsdStaking(ETHEREUM),
      },
      ...(data?.markets ?? [])
        .filter(m => m.type === MarketType.Lend && m.liquidityUsd >= MIN_LIQUIDITY_USD && m.rates.lendApy != null)
        .toSorted((a, b) => (b.rates.lendApy ?? 0) - (a.rates.lendApy ?? 0))
        .slice(0, COUNT)
        .map(m => ({
          key: m.controllerAddress,
          title: t`Lend ${m.assets.borrowed.symbol} against ${m.assets.collateral.symbol}`,
          subtitle: t`${m.blockchainId} · ${usd(m.liquidityUsd)} available`,
          value: apy(m.rates.lendApy),
          href: m.url,
        })),
    ],
    [data, scrvUsd.data],
  )
  return <LinkListCard title={t`Where to earn now: lending`} loading={isLoading} rows={rows} />
}

/** Protocols that raise what a Curve LP earns, with their TVL. */
export function EcosystemProtocolsCard() {
  const { data, isLoading } = useEcosystemProtocols({})
  return (
    <LinkListCard
      title={t`Earn more on top of Curve`}
      loading={isLoading}
      rows={ECOSYSTEM_PROTOCOLS.map(p => ({
        key: p.slug,
        title: p.name,
        subtitle: p.description,
        value: t`TVL ${usd(data?.find(x => x.slug === p.slug)?.tvl)}`,
        href: p.url,
      }))}
    />
  )
}
