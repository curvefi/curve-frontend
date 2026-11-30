import { simulateContractCall } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { DepositParams, DepositQuery } from '@/stellar/features/deposit/types'
import { calculateMinimumMint } from '@/stellar/lib/amounts'
import { depositValidationSuite } from '@/stellar/queries/validation/deposit.validation'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { toBigIntArray, toWei, toWeiArray } from '@ui/lib/decimal'

export const {
  useQuery: useDepositSimulation,
  invalidate: invalidateDepositSimulation,
  fetchQuery: fetchDepositSimulation,
} = queryFactory({
  queryKey: ({ network, pool, amounts, decimals, account, expectedLp, slippage, supply, maxAmounts }: DepositParams) =>
    ({
      name: 'add_liquidity',
      network,
      pool,
      amounts,
      decimals,
      account,
      expectedLp,
      slippage,
      supply,
      maxAmounts,
    }) as const,
  queryFn: ({ network, pool, account, amounts, decimals, expectedLp, slippage }: DepositQuery) =>
    simulateContractCall<bigint>({
      network,
      contractId: pool,
      method: 'add_liquidity',
      args: [
        account,
        toBigIntArray(toWeiArray(amounts, decimals)).map(amount => amount ?? 0n),
        BigInt(toWei(calculateMinimumMint(expectedLp, slippage), LP_TOKEN_DECIMALS)),
        account,
      ],
      account,
    }),
  category: 'stellar.transaction',
  validationSuite: depositValidationSuite,
})
