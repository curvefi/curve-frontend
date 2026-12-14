import { type ChangeEvent } from 'react'
import { getLeverageValueColor } from '@/llamalend/features/market-position-details/market-position-details.utils'
import { formatLeverage } from '@/llamalend/widgets/action-card/info-actions.helpers'
import type { Decimal } from '@primitives/decimal.utils'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { mapQuery, type QueryOrValue, type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

const TEST_ID_PREFIX = 'leverage'

export const LeverageInput = ({
  checked,
  leverage,
  onToggle,
}: {
  /** A query shows its loading and error states on the checkbox */
  checked: QueryOrValue<boolean | undefined>
  /** A `null` query hides the leverage, a `null` value shows it as unavailable */
  leverage: { current?: QueryProp<Decimal | null>; future: QueryProp<Decimal | null> } | null
  onToggle: (event: ChangeEvent<HTMLInputElement>) => void
}) => (
  <CheckboxField
    checked={checked}
    label={t`Enable leverage`}
    testIdPrefix={TEST_ID_PREFIX}
    onChange={onToggle}
    endContent={
      leverage && (
        <ActionInfo
          label={t`Leverage`}
          value={mapQuery(leverage.current, formatLeverage)}
          futureValue={mapQuery(leverage.future, formatLeverage)}
          currentValueColor={getLeverageValueColor(leverage.current?.data)}
          valueColor={getLeverageValueColor(leverage.future.data)}
          size="medium"
          testId={TEST_ID_PREFIX}
        />
      )
    }
  />
)
