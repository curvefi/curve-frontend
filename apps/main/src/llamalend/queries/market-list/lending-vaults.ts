import { LEND_CHAINS } from '@curvefi/prices-api'
import {
  getUserLendingPositions,
  getUserMarkets,
  getUserMarketStats,
  USER_MARKETS_FIRST_PAGE,
  type UserMarketStats,
} from '@curvefi/prices-api/llamalend'
import { paginate } from '@curvefi/prices-api/paginate'
import type { ChainNameQuery, UserParams, UserQuery } from '@evm-ui/queries/query-types'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import {
  type UserContractParams,
  type UserContractQuery,
  userContractValidationSuite,
} from '@evm-ui/queries/validation/user-contract-validation'
import type { Address } from '@primitives/address.utils'
import { type Nullish, fromEntries } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiChainNameValidationGroup } from '@ui/lib/validation/prices-chain-validation'
import { type FieldsOf } from '@ui/lib/validation/types'

type UserChainNameQuery = UserQuery & ChainNameQuery
type UserChainNameParams = FieldsOf<UserChainNameQuery>

const userChainNameValidationSuite = createValidationSuite((params: UserChainNameParams) => {
  userAddressValidationGroup(params)
  pricesApiChainNameValidationGroup(params)
})

const {
  getQueryOptions: getUserLendingVaultsOptions,
  getQueryData: getCurrentUserLendingVaults,
  invalidate: invalidateUserLendingVaultsQuery,
  reset: resetUserLendingVaultsQuery,
} = queryFactory({
  queryKey: ({ userAddress, blockchainId }: UserChainNameParams) =>
    ({ name: 'user-lending-vaults', version: 3, blockchainId, userAddress }) as const,
  queryFn: async ({ userAddress, blockchainId }: UserChainNameQuery, options): Promise<Address[]> =>
    (
      await paginate((page, per_page) => getUserMarkets(userAddress, blockchainId, { page, per_page }, options), {
        page: USER_MARKETS_FIRST_PAGE,
      })
    ).map(market => market.controller),
  category: 'llamalend.user',
  validationSuite: userChainNameValidationSuite,
})

const {
  getQueryOptions: getUserLendingVaultStatsOptions,
  invalidate: invalidateUserLendingVaultStats,
  reset: resetUserLendingVaultStats,
} = queryFactory({
  queryKey: ({ userAddress, contractAddress, blockchainId }: UserContractParams) =>
    ({ name: 'getUserMarketStats', version: 2, blockchainId, contractAddress, userAddress }) as const,
  queryFn: async (
    { userAddress, contractAddress, blockchainId }: UserContractQuery,
    options,
  ): Promise<UserMarketStats> => getUserMarketStats(userAddress, blockchainId, contractAddress, options),
  category: 'llamalend.user',
  validationSuite: userContractValidationSuite,
})

export const invalidateAllUserLendingVaults = async (userAddress: Address | Nullish) => {
  await Promise.all(
    LEND_CHAINS.flatMap(blockchainId => [
      invalidateUserLendingVaultsQuery({ userAddress, blockchainId }),
      ...(getCurrentUserLendingVaults({ userAddress, blockchainId })?.map(contractAddress =>
        invalidateUserLendingVaultStats({ userAddress, blockchainId, contractAddress }),
      ) ?? []),
    ]),
  )
}

export const resetAllUserLendingVaults = async (userAddress: Address | Nullish) => {
  await Promise.all(
    LEND_CHAINS.flatMap(blockchainId => [
      resetUserLendingVaultsQuery({ userAddress, blockchainId }),
      ...(getCurrentUserLendingVaults({ userAddress, blockchainId })?.map(contractAddress =>
        resetUserLendingVaultStats({ userAddress, blockchainId, contractAddress }),
      ) ?? []),
    ]),
  )
}

export type LendingPosition = { supplied: number; earnings: number; boostMultiplier: number | null }

export type UserLendingSupplies = Record<Address, LendingPosition>

/**
 * Fetches the user's lending supplies across all chains.
 */
const {
  getQueryOptions: getUserLendingSuppliesOptions,
  invalidate: invalidateUserLendingSuppliesQuery,
  reset: resetUserLendingSuppliesQuery,
} = queryFactory({
  queryKey: ({ userAddress, blockchainId }: UserChainNameParams) =>
    ({ name: 'user-lending-supplies', version: 6, blockchainId, userAddress }) as const,
  category: 'llamalend.user',
  queryFn: async ({ userAddress, blockchainId }: UserChainNameQuery, options): Promise<UserLendingSupplies> => {
    const positions = await paginate(
      (page, per_page) => getUserLendingPositions(userAddress, blockchainId, { page, per_page }, options),
      { page: USER_MARKETS_FIRST_PAGE },
    )
    return fromEntries(
      positions
        .filter(p => p.totalCurrentAssets > 0)
        .map(({ vaultAddress, totalCurrentAssets, earnings, boostMultiplier }) => [
          vaultAddress,
          { supplied: totalCurrentAssets, earnings, boostMultiplier },
        ]),
    )
  },
  validationSuite: userChainNameValidationSuite,
})

const invalidateUserLendingSupplies = ({ userAddress }: UserParams) =>
  Promise.all(LEND_CHAINS.map(blockchainId => invalidateUserLendingSuppliesQuery({ userAddress, blockchainId })))

const resetUserLendingSupplies = ({ userAddress }: UserParams) =>
  Promise.all(LEND_CHAINS.map(blockchainId => resetUserLendingSuppliesQuery({ userAddress, blockchainId })))

export {
  getUserLendingSuppliesOptions,
  getUserLendingVaultsOptions,
  getUserLendingVaultStatsOptions,
  invalidateUserLendingSupplies,
  resetUserLendingSupplies,
}
