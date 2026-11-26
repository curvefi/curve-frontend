import {
  useClaimCrvEstimateGas,
  useClaimRewardsEstimateGas,
} from '@/llamalend/queries/supply/supply-claim-estimate-gas.query'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import Stack from '@mui/material/Stack'
import { ACTION_INFO_GROUP_SX } from '@ui/features/forms/action-info/action-info.constants'
import { ActionInfoCollapse } from '@ui/features/forms/action-info/ActionInfoCollapse'
import { ActionInfoGasEstimate } from '@ui/features/forms/action-info/ActionInfoGasEstimate'
import { q } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

type ClaimActionInfoListProps<ChainId extends IChainId> = { params: UserMarketParams<ChainId>; isOpen?: boolean }

export const ClaimActionInfoList = <ChainId extends IChainId>({
  params,
  isOpen,
}: ClaimActionInfoListProps<ChainId>) => (
  <ActionInfoCollapse isOpen={isOpen} testId="claim-action-info-list">
    <Stack sx={ACTION_INFO_GROUP_SX}>
      <ActionInfoGasEstimate
        gas={q(useClaimRewardsEstimateGas(params))}
        label={t`Claim other rewards tx cost`}
        testId="claim-other-rewards-estimated-tx-cost"
      />
      <ActionInfoGasEstimate
        gas={q(useClaimCrvEstimateGas(params))}
        label={t`Claim CRV rewards tx cost`}
        testId="claim-crv-rewards-estimated-tx-cost"
      />
    </Stack>
  </ActionInfoCollapse>
)
