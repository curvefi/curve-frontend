import { partition, sum } from 'lodash'
import type { Address } from '@primitives/address.utils'
import { maybe, maybes, notFalsy, notFalsyArray, type Nullish } from '@primitives/objects.utils'
import { RewardIcon } from '@ui/components/RewardIcon'
import { CampaignTooltipContent } from '@ui/features/campaigns/CampaignTooltipContent'
import type { CampaignRewards } from '@ui/features/campaigns/types'
import type { getNetRateTooltipData } from '@ui/features/pool-list/cells/utils'
import { BaseRateTooltipContent } from '@ui/features/pools/BaseRateTooltipContent'
import type { YieldBreakdownRow } from '@ui/features/pools/yield-breakdown/types'
import { combineQueryState } from '@ui/features/queries/combine'
import { constQ, q, type QueryProp } from '@ui/features/queries/util'
import type { AddressDisplay } from '@ui/lib/address'
import { t } from '@ui/lib/i18n'

export type YieldBreakdownData = {
  rows: YieldBreakdownRow[]
  total: number | null
  maxBoostTotal: number | null
  tooltipData?: ReturnType<typeof getNetRateTooltipData>
}

export type YieldBreakdownReward = {
  address: Address
  apr: number
  name: string | null
  symbol: string
  price: QueryProp<number | null>
}

/** Assembles normalized rates without fetching or interpreting chain-specific addresses and gauges. */
export const getYieldBreakdown = ({
  chainId,
  blockchainId,
  addressDisplay,
  base,
  rewards,
  campaigns,
  gauge,
}: {
  chainId: number
  blockchainId: string
  addressDisplay: AddressDisplay
  base: QueryProp<{ day: number | null; week: number | null } | null>
  rewards: QueryProp<YieldBreakdownReward[] | null>
  campaigns: QueryProp<CampaignRewards[] | null>
  gauge?: QueryProp<Pick<YieldBreakdownRow, 'rate' | 'maxBoostRate'> & { rows?: YieldBreakdownRow[] }>
}): QueryProp<YieldBreakdownData> => {
  const gaugeRate = gauge ? gauge.data?.rate : 0
  const gaugeRateRange = maybes([gauge?.data?.rate, gauge?.data?.maxBoostRate], (unboostedRate, boostedRate) => ({
    unboostedRate,
    boostedRate,
  }))
  const baseRate = base.data?.day ?? null
  const baseWeeklyRate = base.data?.week
  const [aprCampaigns, pointsCampaigns] = partition(campaigns.data ?? [], ({ reward }) => reward?.type === 'apr')

  const rewardRows = rewards.data?.map(reward => getRewardRow({ chainId, blockchainId, addressDisplay, reward }))
  const campaignRows = getCampaignRows({ chainId, addressDisplay, campaigns: aprCampaigns })
  const baseRow = getBaseRow({ dailyRate: baseRate, weeklyRate: baseWeeklyRate })
  const rows = notFalsyArray(gauge?.data?.rows, rewardRows, campaignRows, [baseRow])

  // combineQueries would hide partial data; combine only state to retain it alongside loading/errors.
  const state = combineQueryState(base, rewards, gauge, campaigns)
  const total = sum(rows.map(row => row.rate))
  const maxBoostTotal =
    maybe(gaugeRateRange, ({ unboostedRate, boostedRate }) => total - unboostedRate + boostedRate) ?? null

  return q({
    data: {
      rows,
      total,
      maxBoostTotal,
      ...maybes([rewards.data, gaugeRate, campaigns.data], (otherRewards, unboostedCrvRate) => ({
        tooltipData: {
          blockchainId,
          baseRate,
          netRate: total,
          maxNetRate: maxBoostTotal,
          crvRateRange: maxBoostTotal && maxBoostTotal !== total ? (gaugeRateRange ?? null) : null,
          incentiveItems:
            unboostedCrvRate || otherRewards.length || aprCampaigns.length
              ? {
                  incentivesRate: total - (baseRate ?? 0), // baseRate is always null for lite networks
                  unboostedCrvRate,
                  extraRewards: otherRewards.map(({ address, apr, name, symbol }) => ({ address, apr, name, symbol })),
                  campaigns: aprCampaigns,
                }
              : null,
          pointsCampaigns,
        },
      })),
    },
    ...state,
  })
}

const getRewardRow = ({
  chainId,
  blockchainId,
  addressDisplay,
  reward: { apr: rate, symbol, address, price },
}: {
  chainId: number
  blockchainId: string
  addressDisplay: AddressDisplay
  reward: YieldBreakdownReward
}): YieldBreakdownRow => ({
  source: { token: { address }, blockchainId, iconPosition: 'left', primary: symbol },
  address,
  displayAddress: addressDisplay.shortenAddress(address),
  explorerUrl: addressDisplay.scanTokenPath(chainId, address),
  price,
  rate,
})

const getCampaignRows = ({
  chainId,
  addressDisplay,
  campaigns,
}: {
  chainId: number
  addressDisplay: AddressDisplay
  campaigns: CampaignRewards[]
}) =>
  campaigns.flatMap(campaign => {
    const { reward, symbol, platform, platformImageId } = campaign
    return notFalsy<YieldBreakdownRow>(
      reward?.type === 'apr' && {
        source: {
          icon: <RewardIcon src={platformImageId} alt={platform} size="lg" />,
          iconPosition: 'left',
          primary: symbol,
        },
        address: reward.address,
        displayAddress: maybe(reward.address, addressDisplay.shortenAddress),
        explorerUrl: addressDisplay.scanAddressPath(chainId, reward.address),
        price: constQ(reward.price),
        rate: reward.value,
        rateTooltip: { title: <CampaignTooltipContent campaign={campaign} showRate={false} />, clickable: true },
      },
    )
  })

const getBaseRow = ({
  dailyRate,
  weeklyRate,
}: {
  dailyRate: number | null
  weeklyRate: number | Nullish
}): YieldBreakdownRow => ({
  source: { icon: null, iconPosition: 'left', primary: t`Base APR` },
  rate: dailyRate,
  rateTooltip: {
    title: t`Base APR`,
    body: <BaseRateTooltipContent dailyRate={dailyRate} weeklyRate={weeklyRate} />,
    clickable: true,
  },
})
