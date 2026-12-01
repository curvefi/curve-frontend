import { ActionInfoCollapse } from '@/llamalend/widgets/action-card/ActionInfoCollapse'
import { ACTION_INFO_GROUP_SX } from '@/llamalend/widgets/action-card/info-actions.helpers'
import { ScrvUsdExchangeRateActionInfo } from '@/loan/components/PageCrvUsdStaking/ScrvUsdExchangeRateActionInfo'
import { useScrvUsdPreviewWithdraw } from '@/loan/entities/scrvusd-preview.query'
import { useScrvUsdWithdrawEstimateGas } from '@/loan/entities/scrvusd-withdraw-estimate-gas.query'
import type { ScrvUsdWithdrawFormValues, ScrvUsdWithdrawParams } from '@/loan/entities/scrvusd.validation'
import Stack from '@mui/material/Stack'
import { formatNumber } from '@primitives/number.utils'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { ActionInfoGasEstimate } from '@ui/features/forms/action-info/ActionInfoGasEstimate'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { mapQuery, q } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

type ScrvUsdWithdrawInfoListProps = {
  params: ScrvUsdWithdrawParams
  form: Pick<ValidatedForm<ScrvUsdWithdrawFormValues>, 'isTouched'>
}

export const ScrvUsdWithdrawInfoList = ({ params, form }: ScrvUsdWithdrawInfoListProps) => {
  const isOpen = form.isTouched('withdrawAmount')
  const expectedCrvUsd = useScrvUsdPreviewWithdraw(params, isOpen)
  return (
    <ActionInfoCollapse isOpen={isOpen} testId="scrvusd-withdraw-action-info-list">
      <Stack sx={ACTION_INFO_GROUP_SX}>
        <ActionInfo
          label={t`You receive`}
          value={mapQuery(expectedCrvUsd, data => formatNumber(data, 'token.amount'))}
          valueRight="crvUSD"
          size="small"
          testId="scrvusd-withdraw-receive"
        />
        <ScrvUsdExchangeRateActionInfo chainId={params.chainId} enabled={isOpen} />
        <ActionInfoGasEstimate gas={q(useScrvUsdWithdrawEstimateGas(params, isOpen))} />
      </Stack>
    </ActionInfoCollapse>
  )
}
