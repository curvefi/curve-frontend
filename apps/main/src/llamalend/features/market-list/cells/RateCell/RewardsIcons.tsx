import lodash from 'lodash'
import { useFilteredRewards } from '@/llamalend/hooks/useFilteredRewards'
import { hasScrvUsd } from '@/llamalend/llama.utils'
import { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { type ExtraIncentive, MarketRateType } from '@evm-ui/types/market'
import { MAINNET_CRV_ADDRESS, SCRVUSD_VAULT_ADDRESS } from '@evm-ui/utils'
import Stack from '@mui/material/Stack'
import { RewardIcon } from '@ui/components/RewardIcon'
import { TokenIcon } from '@ui/components/TokenIcon'
import type { CampaignRewards } from '@ui/features/campaigns/types'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useMarketExtraIncentives } from '../../hooks/useMarketExtraIncentives'

const { IconSize } = SizesAndSpaces

type RateRewardsIconsProps = {
  showCollateralCrv?: boolean
  showScrvUsd?: boolean
  extraIncentives?: ExtraIncentive[]
  rewards?: CampaignRewards[]
}

/** Icons of the extras on top of a rate: collateral CRV, scrvUSD, incentives and campaigns */
export const RateRewardsIcons = ({
  showCollateralCrv,
  showScrvUsd,
  extraIncentives = [],
  rewards = [],
}: RateRewardsIconsProps) => (
  <Stack
    direction="row"
    data-testid="rewards-icons"
    sx={{
      minWidth: IconSize.md,
      '&:empty': { display: 'none' },
      '& svg, & img': { '&:not(:last-child)': { marginInline: '-8px' } },
    }}
  >
    {showCollateralCrv && <TokenIcon blockchainId="ethereum" token={{ address: MAINNET_CRV_ADDRESS }} size="mui-sm" />}
    {showScrvUsd && <TokenIcon blockchainId="ethereum" token={{ address: SCRVUSD_VAULT_ADDRESS }} size="mui-sm" />}
    {extraIncentives.map(({ title, address, blockchainId }) => (
      <TokenIcon key={title} blockchainId={blockchainId} token={{ address }} size="mui-sm" />
    ))}
    {lodash.uniqBy(rewards, 'platformImageId').map(({ platformImageId, platform }) => (
      <RewardIcon size="sm" key={platformImageId} src={platformImageId} alt={platform} />
    ))}
  </Stack>
)

export const RewardsIcons = ({
  market: { rewards, type: marketType, rates, collateralYields },
  rateType,
}: {
  market: LlamaMarket
  rateType: MarketRateType
}) => (
  <RateRewardsIcons
    showCollateralCrv={rateType === MarketRateType.Borrow && collateralYields.crvApr != null}
    showScrvUsd={rateType === MarketRateType.Supply && hasScrvUsd(marketType)}
    extraIncentives={useMarketExtraIncentives(rateType, rates.incentives, rates.lendCrvAprUnboosted)}
    rewards={useFilteredRewards(rewards, marketType, rateType)}
  />
)
