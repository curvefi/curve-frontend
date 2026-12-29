import type { PoolFormContext } from '@/dex/mutations/usePoolMutation'
import { useDepositPriceImpact } from '@/dex/queries/deposit/deposit-bonus.query'
import { useDepositEstimateGas } from '@/dex/queries/deposit/deposit-estimate-gas.query'
import { useDepositExpectedLp } from '@/dex/queries/deposit/deposit-expected.query'
import type { SlippageType } from '@ui/features/forms/slippage/slippage.utils'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import {
  LP_TOKEN_DECIMALS,
  type PoolDepositComputed,
  type PoolDepositValues,
} from '@ui/features/pool-forms/pool-form.utils'
import { PoolActionInfoList } from '@ui/features/pool-forms/PoolActionInfoList'
import { calculateMinimumReceived } from '@ui/features/pool-forms/swap/swap.utils'
import { mapQuery, q } from '@ui/features/queries/util'
import type { UserDepositParams } from '../types'

type DepositActionInfoListProps = {
  form: ValidatedForm<PoolDepositValues, PoolFormContext, PoolDepositComputed>
  params: UserDepositParams
  slippageType: SlippageType | undefined
}

export const DepositActionInfoList = ({ form, params, slippageType }: DepositActionInfoListProps) => {
  const slippage = form.context.slippage
  const expectedLp = q(useDepositExpectedLp(params))
  return (
    <PoolActionInfoList
      expectedLp={expectedLp}
      expectedLpLabel="Expected LP received"
      expectedLpTestId="pool-deposit-expected-lp"
      minimumLp={mapQuery(expectedLp, value => calculateMinimumReceived(value, slippage, LP_TOKEN_DECIMALS))}
      priceImpact={useDepositPriceImpact(params, form.params.isSeed === false)}
      gas={useDepositEstimateGas(params)}
      form={form}
      userAddress={params.userAddress}
      slippageType={slippageType}
    />
  )
}
