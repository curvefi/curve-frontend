import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import { isComplete } from '@primitives/array.utils'
import { t } from '@ui/lib/i18n'
import { getBalancedAmounts } from '../balanced-amounts.utils'
import { PoolTokenRows } from '../PoolTokenInputs'
import { BalancedDepositCheckbox } from './BalancedDepositCheckbox'
import { DepositForm, type DepositFormProps } from './DepositForm'
import { DepositTokenInput } from './DepositTokenInput'

export const AdvancedDepositForm = (props: DepositFormProps) => {
  const { form, tokens, reserves, decimals, isSeed, inputsDisabled, maxAmounts, isPending, wallet } = props
  return (
    <DepositForm {...props}>
      {isSeed.data && (
        <Alert severity="info" variant="outlined" data-testid="pool-deposit-seed-alert">
          <AlertTitle>{t`The first deposit must fund every coin`}</AlertTitle>
        </Alert>
      )}
      <PoolTokenRows tokens={tokens}>
        {(token, index) => (
          <DepositTokenInput
            key={token.address}
            form={form}
            index={index}
            token={token}
            max={maxAmounts?.[index]}
            disabled={inputsDisabled === true || (inputsDisabled === 'first-only' && index > 0)}
            onBalance={value =>
              form.update({
                amounts:
                  form.values.isBalanced && isComplete(reserves.data) && isComplete(decimals.data)
                    ? getBalancedAmounts(reserves.data, decimals.data, value, index)
                    : form.values.amounts?.with(index, value),
              })
            }
          />
        )}
      </PoolTokenRows>
      <BalancedDepositCheckbox
        form={form}
        decimals={decimals}
        maxAmounts={maxAmounts}
        reserves={reserves}
        isConnected={wallet.isConnected}
        disabled={
          isPending || isSeed.data === true || (wallet.isConnected && !maxAmounts?.every(({ data }) => data != null))
        }
      />
    </DepositForm>
  )
}
