import { getAddress } from 'viem'
import { useNetworkByChain } from '@/dex/entities/networks'
import { usePoolCampaignsByAddress } from '@/dex/features/pool-information/hooks/usePoolCampaignsByAddress'
import { usePoolGaugeStatus } from '@/dex/queries/pool-gauge-status.query'
import { usePoolRewardsApy } from '@/dex/queries/pool-rewards-apy.query'
import type { ChainId } from '@/dex/types/main.types'
import { useTokenUsdRate, useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import { MAINNET_CRV, MAINNET_CRV_ADDRESS, shortenAddress } from '@evm-ui/utils/address'
import { scanAddressPath, scanTokenPath } from '@legacy-ui/utils'
import type { Address } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'
import { maybe, maybes, notFalsy } from '@primitives/objects.utils'
import { CrvRateTooltipContent } from '@ui/features/pools/CrvRateTooltipContent'
import type { YieldBreakdownRow } from '@ui/features/pools/yield-breakdown/types'
import { getYieldBreakdown, type YieldBreakdownData } from '@ui/features/pools/yield-breakdown/yield-breakdown.utils'
import { DISABLED_Q, fallbackQ, mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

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
  const { data: missingTokenRates } = mapQuery(
    other,
    rewards => rewards?.flatMap(({ tokenAddress, tokenPrice }) => (tokenPrice == null ? [tokenAddress] : [])) ?? null,
  )

  const fallbackTokenRates = useTokenUsdRates(
    { chainId, tokenAddresses: missingTokenRates ?? [] },
    !!missingTokenRates?.length,
  )

  const crvPrice = q(useTokenUsdRate({ chainId: Chain.Ethereum, tokenAddress: MAINNET_CRV_ADDRESS }))

  const gaugeStatus = usePoolGaugeStatus({ chainId, poolAddress })
  const [unboostedCrvRate, maxBoostCrvRate] = gaugeStatus.data === 'inactive' ? [0, 0] : (crv.data ?? [null, null])

  return getYieldBreakdown({
    chainId,
    blockchainId: network.blockchainId,
    addressDisplay: { shortenAddress, scanTokenPath, scanAddressPath },
    base,
    rewards: mapQuery(
      other,
      rewards =>
        rewards?.map(({ apy: apr, name, symbol, tokenAddress, tokenPrice }) => ({
          address: getAddress(tokenAddress),
          apr,
          name,
          symbol,
          price: fallbackQ(
            mapQuery(other, () => tokenPrice),
            fallbackTokenRates[tokenAddress] ?? DISABLED_Q,
          ),
        })) ?? null,
    ),
    campaigns: mapQuery(campaigns, campaigns =>
      campaigns.map(campaign =>
        campaign.reward?.type === 'apr'
          ? { ...campaign, reward: { ...campaign.reward, address: maybe(campaign.reward.address, getAddress) } }
          : campaign,
      ),
    ),
    gauge: q({
      ...crv,
      data: {
        rate: unboostedCrvRate,
        maxBoostRate: maxBoostCrvRate,
        rows: getCrvRows({ rate: unboostedCrvRate, maxBoostRate: maxBoostCrvRate, price: crvPrice }),
      },
    }),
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
