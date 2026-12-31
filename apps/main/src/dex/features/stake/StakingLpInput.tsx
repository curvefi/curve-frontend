import { usePoolContext } from '@/dex/features/pool-context'
import { getPoolDepositTokenAddresses } from '@/dex/hooks/usePoolTokenDepositBalances'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { zip } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe } from '@primitives/objects.utils'
import { TokenLabel } from '@ui/components/TokenLabel'
import { FormTokenInput } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { decimalMultiply } from '@ui/lib/decimal'
import type { StakingComputed, StakingFormValues } from './types'

export const StakingLpInput = ({
  form,
  balance,
  label,
  balanceTooltip,
  message,
  testId,
}: {
  form: ValidatedForm<StakingFormValues, UserPoolParams, StakingComputed>
  balance: QueryProp<Decimal>
  label: string
  balanceTooltip?: string
  message?: string
  testId: string
}) => {
  const { chainId, blockchainId, pool, tokens, tokenAddresses } = usePoolContext()
  const { lpTokenAddress } = getPoolDepositTokenAddresses(pool.data)
  const usdRate = q(useTokenUsdRate({ chainId, tokenAddress: lpTokenAddress }))
  return (
    <FormTokenInput
      form={form}
      name="lpAmount"
      label={label}
      tokenSelector={
        <TokenLabel
          blockchainId={blockchainId}
          token={
            lpTokenAddress && {
              address: lpTokenAddress,
              lpCoins: combineQueries([tokenAddresses, tokens], (addresses, symbols) =>
                zip(addresses, symbols).map(([address, symbol]) => ({ address, symbol })),
              ),
            }
          }
          label={pool.data?.name}
          size="md"
        />
      }
      max={{ balance }}
      relatedFields={['maxLpAmount']}
      walletBalance={{ balance, symbol: pool.data?.symbol, usdRate, tooltip: balanceTooltip }}
      inputBalanceUsd={mapQuery(usdRate, rate => maybe(form.values.lpAmount, amount => decimalMultiply(amount, rate)))}
      onBalance={lpAmount => form.update({ lpAmount })}
      message={message}
      disabled={form.formState.isSubmitting}
      testId={testId}
    />
  )
}
