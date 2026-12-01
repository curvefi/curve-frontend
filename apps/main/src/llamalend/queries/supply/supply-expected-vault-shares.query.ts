import type { Decimal } from '@primitives/decimal.utils'
import { queryFactory } from '@ui/features/queries/factory'
import {
  DepositParams,
  DepositQuery,
  depositValidationSuite,
  requireVault,
  WithdrawParams,
  WithdrawQuery,
  withdrawValidationSuite,
} from '../validation/supply.validation'

/**
 * Queries the expected vault shares after depositing a specific amount.
 */
export const { useQuery: useDepositExpectedVaultShares } = queryFactory({
  queryKey: ({ chainId, marketId, userAddress, depositAmount }: DepositParams) =>
    ({ name: 'previewDeposit', chainId, marketId, userAddress, depositAmount }) as const,
  queryFn: async ({ marketId, depositAmount }: DepositQuery) =>
    (await requireVault(marketId).vault.previewDeposit(depositAmount)) as Decimal,
  category: 'llamalend.supply',
  validationSuite: depositValidationSuite,
})

/**
 * Queries the expected vault shares burned when withdrawing a specific amount.
 */
export const { useQuery: useWithdrawExpectedVaultShares } = queryFactory({
  queryKey: ({ chainId, marketId, userAddress, withdrawAmount, isFull, userVaultShares }: WithdrawParams) =>
    ({ name: 'previewWithdraw', chainId, marketId, userAddress, withdrawAmount, isFull, userVaultShares }) as const,
  queryFn: async ({ marketId, withdrawAmount, isFull, userVaultShares }: WithdrawQuery) =>
    isFull ? userVaultShares : ((await requireVault(marketId).vault.previewWithdraw(withdrawAmount)) as Decimal),
  category: 'llamalend.supply',
  validationSuite: withdrawValidationSuite,
})
