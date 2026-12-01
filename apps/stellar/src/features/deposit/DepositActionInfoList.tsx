import { asAddress } from '@/stellar/features/connect-wallet/address'
import { calculateMinimumMint } from '@/stellar/lib/amounts'
import { useGasEstimation } from '@/stellar/lib/gas'
import { STELLAR_SLIPPAGE_TYPE } from '@/stellar/lib/pool.constants'
import { useDepositSimulation } from '@/stellar/queries/deposit/deposit-simulation.query'
import { useExpectedLp } from '@/stellar/queries/pool/expected-lp.query'
import { usePoolConfig } from '@/stellar/queries/pool/pool-config.query'
import { usePoolSupply } from '@/stellar/queries/pool/pool-supply.query'
import { useTokenBalance } from '@/stellar/queries/token/token-balance.query'
import { useTokenDecimals } from '@/stellar/queries/token/token-decimals.query'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { getPoolAmounts } from '@ui/features/pool-forms/pool-form.utils'
import { PoolActionInfoList } from '@ui/features/pool-forms/PoolActionInfoList'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'
import { decimalEqual, decimalSum } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import type { DepositCalculatedValues, DepositFormContext, DepositFormQuery, DepositFormValues } from './types'
import { useDepositPriceImpact } from './useDepositPriceImpact'

export const DepositActionInfoList = ({
  params,
  form,
}: {
  params: DepositFormQuery
  form: ValidatedForm<DepositFormValues, DepositFormContext, DepositCalculatedValues>
}) => {
  const { account, pool, slippage, tokenCount } = params
  const queryParams = { ...params, amounts: getPoolAmounts(params, tokenCount) }
  const expectedLp = q(useExpectedLp({ ...queryParams, isDeposit: true }))
  const config = usePoolConfig(params)
  const supply = usePoolSupply(params)
  const simulation = useDepositSimulation({ ...queryParams, expectedLp })
  const lpDecimals = q(useTokenDecimals({ ...params, token: pool }))
  const lpBalance = useTokenBalance({ ...params, token: pool, decimals: lpDecimals })
  return (
    <PoolActionInfoList
      slippageType={STELLAR_SLIPPAGE_TYPE}
      expectedLp={expectedLp}
      expectedLpLabel={t`Expected LP received`}
      expectedLpTestId="pool-deposit-expected-lp"
      minimumLp={mapQuery(expectedLp, value => calculateMinimumMint(value, slippage))}
      currentLp={q(lpBalance)}
      currentLpTestId="pool-deposit-current-lp"
      projectedLp={combineQueries([lpBalance, expectedLp], decimalSum)}
      priceImpact={useDepositPriceImpact(queryParams, expectedLp)}
      seedLock={combineQueries([config, supply], ({ seedLock }, value) => (decimalEqual(value, '0') ? seedLock : null))}
      gas={useGasEstimation(params, simulation)}
      slippage={slippage}
      onSlippageChange={slippage => form.update({ slippage }, { mode: 'immediate' })}
      userAddress={asAddress(account)}
    />
  )
}
