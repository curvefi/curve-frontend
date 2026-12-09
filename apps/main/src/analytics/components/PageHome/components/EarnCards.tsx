import { useMemo } from 'react'
import { LinkListCard } from '@/analytics/features/charts/components/LinkListCard'
import { OpportunityCards } from '@/analytics/features/charts/components/OpportunityCards'
import { useVeCrvHoldersQuery } from '@/dao/entities/vecrv-holders'
import { formatHolderName } from '@/dao/utils'
import { useLlamaMarkets } from '@/llamalend/queries/market-list/llama-markets'
import { useScrvUsdStatistics } from '@/llamalend/queries/scrvusd-statistics.query'
import { crvUsdPages, dexPages } from '@evm-ui/shared/routes'
import { MarketType } from '@evm-ui/types/market'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import { notFalsy, type Nullish } from '@primitives/objects.utils'
import { t } from '@ui/lib/i18n'
import { ECOSYSTEM_PROTOCOLS, useEcosystemProtocols } from '../queries/useEcosystemProtocols.query'
import { PEG_SIZE, useLiquidLockers } from '../queries/useLiquidLockers.query'
import { COUNT as POOL_COUNT, MIN_TVL_USD, useTopPoolYields } from '../queries/useTopPoolYields.query'

const ETHEREUM = { blockchainId: 'ethereum' }
const MIN_LIQUIDITY_USD = 100_000
const COUNT = 5

const percent = (value: number) => formatNumber(value, 'percent.value')
const usd = (value: number | Nullish) => formatNumber(value, 'usd.notional')

/** Pools across chains that pay the most in fees, CRV and incentives together. */
export function EarnDexCard() {
  const { data, isLoading } = useTopPoolYields({})
  return (
    <OpportunityCards
      title={t`Where to earn now: pools`}
      selection={t`The ${POOL_COUNT} pools paying the most across all chains, counting last week's trading fees, CRV without a boost and extra incentives. Only pools holding over ${usd(MIN_TVL_USD)}. Yield Basis pools are left out, since their fees go to Yield Basis depositors.`}
      loading={isLoading}
      items={(data ?? []).map(pool => ({
        key: `${pool.blockchainId}-${pool.address}`,
        title: pool.name,
        subtitle: t`${pool.blockchainId} · TVL ${usd(pool.tvlUsd)}`,
        apy: pool.totalApr,
        rate: t`APR`,
        breakdown: notFalsy(
          !!pool.baseWeeklyApr && t`Fees ${percent(pool.baseWeeklyApr)}`,
          !!pool.crvApr && t`CRV ${percent(pool.crvApr)}`,
          !!pool.incentivesApr && t`Incentives ${percent(pool.incentivesApr)}`,
        ).join(' + '),
        href: dexPages.pool({ blockchainId: pool.blockchainId, poolAddress: pool.address }),
        blockchainId: pool.blockchainId,
        tokens: pool.coins,
      }))}
    />
  )
}

/** Best supply rates on LlamaLend plus scrvUSD, the savings rate for holding crvUSD. */
export function EarnLlamalendCard() {
  const { data, isLoading } = useLlamaMarkets({ userAddress: undefined, enableDeprecatedMarkets: false })
  const scrvUsd = useScrvUsdStatistics({})
  const items = useMemo(
    () => [
      {
        key: 'scrvusd',
        title: t`scrvUSD savings`,
        subtitle: t`Deposit crvUSD, earn from crvUSD borrowers`,
        apy: scrvUsd.data?.apyProjected,
        href: crvUsdPages.crvUsdStaking(ETHEREUM),
        blockchainId: 'ethereum',
      },
      ...(data?.markets ?? [])
        .filter(m => m.type === MarketType.Lend && m.liquidityUsd >= MIN_LIQUIDITY_USD && m.rates.lendApy != null)
        .toSorted((a, b) => (b.rates.lendApy ?? 0) - (a.rates.lendApy ?? 0))
        .slice(0, COUNT)
        .map(m => ({
          key: m.controllerAddress,
          title: t`Lend ${m.assets.borrowed.symbol} against ${m.assets.collateral.symbol}`,
          subtitle: t`${m.blockchainId} · ${usd(m.liquidityUsd)} available`,
          apy: m.rates.lendApy,
          href: m.url,
          blockchainId: m.blockchainId,
          tokens: [m.assets.borrowed, m.assets.collateral],
          action: t`Supply`,
        })),
    ],
    [data, scrvUsd.data],
  )
  return (
    <OpportunityCards
      title={t`Where to earn now: lending`}
      selection={t`scrvUSD, plus the ${COUNT} lending markets with the highest supply rate and at least ${usd(MIN_LIQUIDITY_USD)} available.`}
      loading={isLoading}
      items={items}
    />
  )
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

const tokens = (value: number | undefined) => formatNumber(value, 'token.compact')

/** Liquid lockers: how much veCRV each holds and how close its token trades to CRV in its Curve pool. */
export function LiquidLockersCard() {
  const { data, isLoading } = useLiquidLockers({})
  const holders = useVeCrvHoldersQuery({})
  const rows = (data ?? []).map(locker => {
    const holder = holders.data?.find(h => formatHolderName(h.user) === locker.protocol)
    return {
      key: locker.symbol,
      title: t`${locker.symbol} · ${locker.protocol}`,
      subtitle: t`${holder ? formatNumber(Number(holder.weightRatio), 'percent.value') : '–'} of veCRV · pool ${tokens(locker.crvBalance)} CRV / ${tokens(locker.wrapperBalance)} ${locker.symbol}`,
      value: t`${formatNumber(locker.crvOut && (100 * locker.crvOut) / PEG_SIZE, 'percent.value')} peg`,
      href: dexPages.pool({ blockchainId: 'ethereum', poolAddress: locker.pool }),
    }
  })
  return (
    <LinkListCard
      title={t`Liquid lockers`}
      loading={isLoading}
      rows={rows}
      footer={
        <Typography variant="bodyXsRegular" color="textTertiary">
          {t`Peg is the CRV you get for selling ${PEG_SIZE.toLocaleString()} tokens in the Curve pool, read on-chain.`}
        </Typography>
      }
    />
  )
}
