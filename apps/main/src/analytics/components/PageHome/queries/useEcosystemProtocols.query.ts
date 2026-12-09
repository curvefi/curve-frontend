import { queryFactory } from '@ui/features/queries/factory'
import { t } from '@ui/lib/i18n'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { getProtocolTvl } from './defillama'

/** Protocols built on Curve that raise what a Curve LP earns. `slug` is the DefiLlama protocol id. */
export const ECOSYSTEM_PROTOCOLS = [
  {
    name: 'Convex',
    slug: 'convex-finance',
    url: 'https://www.convexfinance.com',
    description: t`Stake your Curve LP tokens to earn boosted CRV without locking CRV yourself.`,
  },
  {
    name: 'Stake DAO',
    slug: 'stake-dao',
    url: 'https://www.stakedao.org',
    description: t`Liquid lockers and boosted Curve gauges, plus vote markets for veCRV.`,
  },
  {
    name: 'Yearn',
    slug: 'yearn-finance',
    url: 'https://yearn.fi',
    description: t`Vaults that farm Curve pools and auto-compound the rewards.`,
  },
  {
    name: 'Yield Basis',
    slug: 'yield-basis',
    url: 'https://yieldbasis.com',
    description: t`BTC and ETH liquidity on Curve without impermanent loss, funded by crvUSD.`,
  },
  {
    name: 'Resupply',
    slug: 'resupply',
    url: 'https://resupply.fi',
    description: t`Borrow against Curve lending positions to stack extra yield.`,
  },
]

export const { useQuery: useEcosystemProtocols } = queryFactory({
  category: 'analytics.external',
  queryKey: () => ({ name: 'ecosystem-protocols' }) as const,
  queryFn: () =>
    Promise.all(
      ECOSYSTEM_PROTOCOLS.map(async p => ({ ...p, tvl: await getProtocolTvl(p.slug).catch(() => undefined) })),
    ),
  validationSuite: EmptyValidationSuite,
})
