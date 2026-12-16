import Stack from '@mui/material/Stack'
import { formatNumber } from '@primitives/number.utils'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { poolAmountField, poolMaxAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { DISABLED_Q, mapQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { getCreatePoolTokens } from './create-pool.utils'
import { CreatePoolField } from './CreatePoolField'
import type { CreatePoolInputs, CreatePoolLiquidityProps } from './types'

const { Spacing } = SizesAndSpaces

export const CreatePoolLiquidity = ({
  form,
  maxAmounts,
  totalDepositValueUsd,
  inputsDisabled,
  firstLiquidityInputOnly = false,
}: CreatePoolLiquidityProps) => {
  const update: FormValues<CreatePoolInputs>['update'] = form.update // todo: remove after stellar updated validation
  return (
    <Stack component="fieldset" disabled={inputsDisabled} sx={{ minWidth: 0, gap: Spacing.sm }}>
      <CheckboxField
        testIdPrefix="create-pool-seed"
        checked={form.values.addLiquidity}
        disabled={inputsDisabled}
        label={t`Seed pool after deployment`}
        onChange={event => update({ addLiquidity: event.target.checked }, { mode: 'immediate' })}
      />
      {form.values.addLiquidity && (
        <>
          <Stack sx={{ gap: Spacing.sm }}>
            {getCreatePoolTokens(form.values, form.values.tokenCount).map((token, index) => (
              <Stack key={poolAmountField(index)} data-testid="create-pool-liquidity-input">
                <CreatePoolField
                  form={form}
                  name={poolAmountField(index)}
                  relatedField={poolMaxAmountField(index)}
                  label={token?.symbol ?? `${t`Token`} ${index + 1}`}
                  unit={token?.symbol}
                  placeholder={formatNumber(0, 'token.amount')}
                  disabled={inputsDisabled || !token || (firstLiquidityInputOnly && index > 0)}
                />
                {token && (
                  <ActionInfo
                    size="small"
                    label={t`Balance`}
                    value={mapQuery(maxAmounts?.[index] ?? DISABLED_Q, value => formatNumber(value, 'token.balance'))}
                  />
                )}
              </Stack>
            ))}
          </Stack>
          {form.values.poolType && (
            <ActionInfo
              size="small"
              label={t`Pool TVL at deposit`}
              value={mapQuery(totalDepositValueUsd, value => formatNumber(value, 'usd.amount'))}
            />
          )}
        </>
      )}
    </Stack>
  )
}
