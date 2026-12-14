import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries } from '@primitives/objects.utils'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { combineQueries } from '@ui/features/queries/combine'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { getBalancedAmounts, getBalancedWalletAmounts } from '../balanced-amounts.utils'
import { poolAmountField, type PoolDepositValues, type PoolDepositComputed } from '../pool-form.utils'

function getDisconnectedBalancedAmounts(reserves: Decimal[], decimals: number[], amounts: Decimal[]) {
  const index = amounts.findIndex(amount => +amount) // note: purposefully -1 when all amounts are zero
  return getBalancedAmounts(reserves, decimals, amounts[index], index)
}

/** Creates an object with the amounts that should be updated in the form, when selecting the balanced deposit checkbox */
const getBalancedUpdates = (reserves: Decimal[], decimals: number[], amounts: Decimal[], isConnected: boolean) =>
  fromEntries(
    (isConnected
      ? getBalancedWalletAmounts(reserves, decimals, amounts)
      : getDisconnectedBalancedAmounts(reserves, decimals, amounts)
    ).map((amount, index) => [poolAmountField(index), amount]),
  )

export const BalancedDepositCheckbox = ({
  form: { values, update },
  decimals,
  maxAmounts,
  reserves,
  isConnected,
  disabled,
}: {
  form: Pick<ValidatedForm<PoolDepositValues, object, PoolDepositComputed>, 'values' | 'update'>
  decimals: QueryProp<number[]>
  maxAmounts: QueryProp<Decimal>[] | undefined
  reserves: QueryProp<Decimal[]>
  isConnected: boolean
  disabled: boolean
}) => {
  const updates = combineQueries(
    [reserves, decimals, ...(isConnected ? (maxAmounts ?? []) : [])],
    (reserves, decimals, ...balances) =>
      getBalancedUpdates(
        reserves,
        decimals,
        decimals.map((_, index) => (isConnected ? balances[index] : values[poolAmountField(index)]) ?? '0'),
        isConnected,
      ),
  )
  return (
    <CheckboxField
      label={t`Add all coins in a balanced proportion`}
      checked={values.isBalanced}
      disabled={disabled || updates.data == null}
      testIdPrefix="pool-deposit-balanced"
      onChange={({ target: { checked } }) =>
        update({ isBalanced: checked, ...(checked && updates.data) }, { mode: 'immediate' })
      }
    />
  )
}
