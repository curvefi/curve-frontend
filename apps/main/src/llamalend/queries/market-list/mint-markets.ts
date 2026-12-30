import { Chain, MINT_CHAINS } from '@curvefi/prices-api'
import {
  getAllMarkets,
  getUserMarkets,
  getUserMarketStats,
  Market as MintMarketFromApi,
  USER_MARKETS_FIRST_PAGE,
} from '@curvefi/prices-api/crvusd'
import { paginate } from '@curvefi/prices-api/paginate'
import type { ChainNameQuery, UserQuery } from '@evm-ui/queries/query-types'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import {
  UserContractParams,
  UserContractQuery,
  userContractValidationSuite,
} from '@evm-ui/queries/validation/user-contract-validation'
import type { Address } from '@primitives/address.utils'
import { type Nullish, recordEntries } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite, EmptyValidationSuite } from '@ui/lib/validation/lib'
import { pricesApiChainNameValidationGroup } from '@ui/lib/validation/prices-chain-validation'
import { type FieldsOf } from '@ui/lib/validation/types'

type UserChainNameQuery = UserQuery & ChainNameQuery
type UserChainNameParams = FieldsOf<UserChainNameQuery>

const userChainNameValidationSuite = createValidationSuite((params: UserChainNameParams) => {
  userAddressValidationGroup(params)
  pricesApiChainNameValidationGroup(params)
})

export type MintMarket = MintMarketFromApi & { chain: Chain }

export const {
  useQuery: useMintMarkets,
  getQueryOptions: getMintMarketOptions,
  reset: resetMintMarkets,
} = queryFactory({
  queryKey: () => ({ name: 'mint-markets', version: 5 }) as const,
  queryFn: async (_, options): Promise<MintMarket[]> =>
    recordEntries(await getAllMarkets(undefined, options)).flatMap(([chain, markets]) =>
      markets.map(market => ({ ...market, chain })),
    ),
  category: 'llamalend.marketList',
  validationSuite: EmptyValidationSuite,
})

const {
  getQueryOptions: getUserMintMarketsQueryOptions,
  getQueryData: getCurrentUserMintMarkets,
  invalidate: invalidateUserMintMarketsQuery,
  reset: resetUserMintMarketsQuery,
} = queryFactory({
  queryKey: ({ userAddress, blockchainId }: UserChainNameParams) =>
    ({ name: 'user-mint-markets', version: 2, blockchainId, userAddress }) as const,
  queryFn: async ({ userAddress, blockchainId }: UserChainNameQuery, options): Promise<Address[]> =>
    (
      await paginate((page, per_page) => getUserMarkets(userAddress, blockchainId, { page, per_page }, options), {
        page: USER_MARKETS_FIRST_PAGE,
      })
    ).map(market => market.controller),
  category: 'llamalend.user',
  validationSuite: userChainNameValidationSuite,
})

export const getUserMintMarketsOptions = getUserMintMarketsQueryOptions

const {
  getQueryOptions: getUserMintMarketStatsQueryOptions,
  invalidate: invalidateUserMintMarketStats,
  reset: resetUserMintMarketStats,
} = queryFactory({
  queryKey: ({ userAddress, blockchainId, contractAddress }: UserContractParams) =>
    ({ name: 'getUserMarketStats', version: 2, blockchainId, contractAddress, userAddress }) as const,
  queryFn: ({ userAddress, blockchainId, contractAddress }: UserContractQuery, options) =>
    getUserMarketStats(userAddress, blockchainId, contractAddress, options),
  category: 'llamalend.user',
  validationSuite: userContractValidationSuite,
})

export const invalidateAllUserMintMarkets = async (userAddress: Address | Nullish) => {
  await Promise.all(MINT_CHAINS.map(blockchainId => invalidateUserMintMarketsQuery({ userAddress, blockchainId })))

  const invalidateContracts = MINT_CHAINS.flatMap(blockchainId =>
    (getCurrentUserMintMarkets({ userAddress, blockchainId }) ?? []).map(contractAddress =>
      invalidateUserMintMarketStats({ userAddress, blockchainId, contractAddress }),
    ),
  )
  await Promise.all(invalidateContracts)
}

export const resetAllUserMintMarkets = async (userAddress: Address | Nullish) => {
  await Promise.all(MINT_CHAINS.map(blockchainId => resetUserMintMarketsQuery({ userAddress, blockchainId })))

  const resetContracts = MINT_CHAINS.flatMap(blockchainId =>
    (getCurrentUserMintMarkets({ userAddress, blockchainId }) ?? []).map(contractAddress =>
      resetUserMintMarketStats({ userAddress, blockchainId, contractAddress }),
    ),
  )
  await Promise.all(resetContracts)
}

export const getUserMintMarketsStatsOptions = getUserMintMarketStatsQueryOptions
