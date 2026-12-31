import { maybe, repeat } from '@primitives/objects.utils'
import { t } from '@ui/lib/i18n'
import { PoolTokenSelector } from '../PoolTokenSelector'
import { DepositForm, type DepositFormProps } from './DepositForm'
import { DepositTokenInput } from './DepositTokenInput'

export const OneCoinDepositForm = (props: DepositFormProps) => {
  const { form, tokens, maxAmounts, inputsDisabled, isPending } = props
  const index = form.values.tokenIndex
  const token = tokens?.[index]
  return (
    <DepositForm {...props}>
      <DepositTokenInput
        form={form}
        index={index}
        token={token?.data}
        max={maxAmounts?.[index]}
        label={t`Deposit`}
        validationError={token?.error}
        disabled={inputsDisabled !== false}
        onBalance={value => form.update({ amounts: form.values.amounts?.with(index, value) })}
        tokenSelector={
          <PoolTokenSelector
            tokens={tokens}
            selectedIndex={index}
            onToken={tokenIndex =>
              form.update(
                { amounts: maybe(tokens, tokens => repeat(undefined, tokens.length)), isBalanced: false, tokenIndex },
                { mode: 'immediate' },
              )
            }
            disabled={isPending}
            label={t`Deposit token`}
            testId="deposit-token-select"
          />
        }
      />
    </DepositForm>
  )
}
