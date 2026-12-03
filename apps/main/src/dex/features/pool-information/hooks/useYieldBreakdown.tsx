import { partition, sum } from 'lodash'
import { type Address, getAddress } from 'viem'
import { useNetworkByChain } from '@/dex/entities/networks'
import { usePoolCampaignsByAddress } from '@/dex/features/pool-information/hooks/usePoolCampaignsByAddress'
import { usePoolGaugeStatus } from '@/dex/queries/pool-gauge-status.query'
import { type RewardOther, usePoolRewardsApy } from '@/dex/queries/pool-rewards-apy.query'
import type { ChainId } from '@/dex/types/main.types'
import { useTokenUsdRate, useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import { MAINNET_CRV, MAINNET_CRV_ADDRESS, shortenAddress } from '@evm-ui/utils/address'
import { scanAddressPath, scanTokenPath } from '@legacy-ui/utils'
import { Chain } from '@primitives/network.utils'
import { maybe, maybes, notFalsy, notFalsyArray } from '@primitives/objects.utils'
import { RewardIcon } from '@ui/components/RewardIcon'
import type { CampaignRewards } from '@ui/features/campaigns/types'
import type { getNetRateTooltipData } from '@ui/features/pool-list/cells/utils'
import { BaseRateTooltipContent } from '@ui/features/pools/BaseRateTooltipContent'
import { CrvRateTooltipContent } from '@ui/features/pools/CrvRateTooltipContent'
import type { YieldBreakdownRow } from '@ui/features/pools/yield-breakdown/types'
import { combineQueryState } from '@ui/features/queries/combine'
import { constQ, DISABLED_Q, fallbackQ, mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

type YieldBreakdownData = {
  rows: YieldBreakdownRow[]
  total: number | null
  maxBoostTotal: number | null
  tooltipData?: ReturnType<typeof getNetRateTooltipData>
}

/** Prices keep their own query state because a USD price failure doesn't invalidate an APR. */
export const useYieldBreakdown = ({
  chainId,
  poolAddress,
}: {
  chainId: ChainId
  poolAddress: Address
}): QueryProp<YieldBreakdownData> => {
  const { data: network } = useNetworkByChain({ chainId })

  // Upstream calls these APYs, but the rates are APRs and should not be compounded.
  const { base, other, crv } = usePoolRewardsApy({ chainId, poolAddress })
  const campaigns = usePoolCampaignsByAddress({ blockchainId: network?.blockchainId, address: poolAddress })

  // Avoid duplicate price requests when rewards include USD prices; zero is a valid price.
  const missingTokenRates = mapQuery(
    other,
    rewards => rewards?.flatMap(({ tokenAddress, tokenPrice }) => (tokenPrice == null ? [tokenAddress] : [])) ?? null,
  )

  const fallbackTokenRates = useTokenUsdRates(
    { chainId, tokenAddresses: missingTokenRates.data ?? [] },
    !!missingTokenRates.data?.length,
  )

  const crvPrice = q(useTokenUsdRate({ chainId: Chain.Ethereum, tokenAddress: MAINNET_CRV_ADDRESS }))

  const gaugeStatus = usePoolGaugeStatus({ chainId, poolAddress })
  const [unboostedCrvRate, maxBoostCrvRate] = gaugeStatus.data === 'inactive' ? [0, 0] : (crv.data ?? [null, null])
  const crvRateRange = maybes([unboostedCrvRate, maxBoostCrvRate], (unboostedRate, boostedRate) => ({
    unboostedRate,
    boostedRate,
  }))
  const baseRate = maybe(base.data?.day, Number) ?? null
  const baseWeeklyRate = maybe(base.data?.week, Number)
  const [aprCampaigns, pointsCampaigns] = partition(campaigns.data ?? [], ({ reward }) => reward?.type === 'apr')

  const crvRows = getCrvRows({ rate: unboostedCrvRate, maxBoostRate: maxBoostCrvRate, price: crvPrice })
  const rewardRows = other.data?.map(reward =>
    getRewardRow({
      chainId,
      blockchainId: network.blockchainId,
      reward,
      price: fallbackQ(
        mapQuery(other, () => reward.tokenPrice),
        fallbackTokenRates[reward.tokenAddress] ?? DISABLED_Q,
      ),
    }),
  )
  const campaignRows = getCampaignRows({ chainId, campaigns: aprCampaigns })
  const baseRow = getBaseRow({ dailyRate: baseRate, weeklyRate: baseWeeklyRate })
  const rows = notFalsyArray(crvRows, rewardRows, campaignRows, [baseRow])

  // combineQueries would hide partial data; combine only state to retain it alongside loading/errors.
  const state = combineQueryState(base, other, crv, campaigns)
  const total = sum(rows.map(row => row.rate))
  const maxBoostTotal =
    maybe(crvRateRange, ({ unboostedRate, boostedRate }) => total - unboostedRate + boostedRate) ?? null

  return q({
    data: {
      rows,
      total,
      maxBoostTotal,
      ...maybes(
        [baseRate, other.data, unboostedCrvRate, campaigns.data],
        (baseRate, otherRewards, unboostedCrvRate) => ({
          tooltipData: {
            blockchainId: network.blockchainId,
            baseRate,
            netRate: total,
            maxNetRate: maxBoostTotal,
            crvRateRange: maxBoostTotal && maxBoostTotal !== total ? (crvRateRange ?? null) : null,
            incentiveItems:
              unboostedCrvRate || otherRewards.length || aprCampaigns.length
                ? {
                    incentivesRate: total - baseRate,
                    unboostedCrvRate,
                    extraRewards: otherRewards.map(({ apy: apr, name, symbol, tokenAddress }) => ({
                      address: getAddress(tokenAddress),
                      apr,
                      name,
                      symbol,
                    })),
                    campaigns: aprCampaigns,
                  }
                : null,
            pointsCampaigns,
          },
        }),
      ),
    },
    ...state,
  })
}

const getCrvRows = ({ rate, maxBoostRate, price }: Pick<YieldBreakdownRow, 'rate' | 'maxBoostRate' | 'price'>) =>
  notFalsy<YieldBreakdownRow>(
    (rate || maxBoostRate) && {
      source: {
        token: { address: MAINNET_CRV_ADDRESS },
        blockchainId: 'ethereum',
        iconPosition: 'left',
        primary: 'CRV',
      },
      address: getAddress(MAINNET_CRV_ADDRESS),
      displayAddress: shortenAddress(MAINNET_CRV_ADDRESS),
      explorerUrl: scanTokenPath(Chain.Ethereum, MAINNET_CRV_ADDRESS),
      price,
      rate,
      maxBoostRate,
      rateTooltip: maybes([rate, maxBoostRate], (unboostedRate, maximumRate) => ({
        title: t`Gauge APR`,
        body: (
          <CrvRateTooltipContent
            unboostedRate={unboostedRate}
            maximumRate={maximumRate}
            crvToken={{ address: MAINNET_CRV.address, blockchainId: MAINNET_CRV.blockchainId }}
          />
        ),
        clickable: true,
      })),
    },
  )

const getRewardRow = ({
  chainId,
  blockchainId,
  reward: { apy: rate, symbol, tokenAddress },
  price,
}: {
  chainId: number
  blockchainId: string
  reward: RewardOther
  price: QueryProp<number | null>
}): YieldBreakdownRow => {
  const address = getAddress(tokenAddress)
  return {
    source: { token: { address }, blockchainId, iconPosition: 'left', primary: symbol },
    address,
    displayAddress: shortenAddress(address),
    explorerUrl: scanTokenPath(chainId, tokenAddress),
    price,
    rate,
  }
}

const getCampaignRows = ({ chainId, campaigns }: { chainId: number; campaigns: CampaignRewards[] }) =>
  campaigns.flatMap(({ reward, symbol, platform, platformImageId }) =>
    notFalsy<YieldBreakdownRow>(
      reward?.type === 'apr' && {
        source: {
          icon: <RewardIcon src={platformImageId} alt={platform} size="lg" />,
          iconPosition: 'left',
          primary: symbol,
        },
        address: maybe(reward.address, getAddress),
        displayAddress: maybe(reward.address, shortenAddress),
        explorerUrl: scanAddressPath(chainId, reward.address),
        price: constQ(reward.price),
        rate: reward.value,
      },
    ),
  )

const getBaseRow = ({
  dailyRate,
  weeklyRate,
}: {
  dailyRate: number | null
  weeklyRate: number | undefined
}): YieldBreakdownRow => ({
  source: { icon: null, iconPosition: 'left', primary: t`Base APR` },
  rate: dailyRate,
  rateTooltip: {
    title: t`Base APR`,
    body: <BaseRateTooltipContent dailyRate={dailyRate} weeklyRate={weeklyRate} />,
    clickable: true,
  },
})
