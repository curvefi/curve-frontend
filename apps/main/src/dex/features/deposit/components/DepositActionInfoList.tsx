import { useDepositEstimateGas } from '@/dex/queries/deposit/deposit-estimate-gas.query'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { PoolActionInfoList } from '@ui/features/pool-forms/PoolActionInfoList'
import { calculateMinimumReceived } from '@ui/features/pool-forms/swap/swap.utils'
import { mapQuery } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import type { useDepositForm } from '../hooks/useDepositForm'

export const DepositActionInfoList = ({
  form,
  params,
  expectedLp,
  priceImpact,
  boost,
  slippageType,
}: ReturnType<typeof useDepositForm>) => {
  const { slippage, stake } = form.values
  return (
    <PoolActionInfoList
      expectedLp={expectedLp}
      expectedLpLabel={stake ? t`Expected LP staked` : t`Expected LP received`}
      expectedLpTestId="pool-deposit-expected-lp"
      minimumLp={mapQuery(expectedLp, value => calculateMinimumReceived(value, slippage, LP_TOKEN_DECIMALS))}
      priceImpact={priceImpact}
      gas={useDepositEstimateGas(params)}
      form={form}
      userAddress={params.userAddress}
      slippageType={slippageType}
      boost={boost}
    />
  )
}
