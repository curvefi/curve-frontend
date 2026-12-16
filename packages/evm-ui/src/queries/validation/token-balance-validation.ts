import type { Address } from 'viem'
import type { UserChainParams, UserChainQuery } from '@evm-ui/queries/query-types'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { tokenValidationGroup } from '@evm-ui/queries/validation/token-validation'
import { isEmpty } from '@primitives/objects.utils'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { createValidationSuite, validate } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

export type TokenBalanceQuery = UserChainQuery & { tokenAddress: Address }

const tokenBalanceValidationSuite = createValidationSuite((params: FieldsOf<TokenBalanceQuery>) => {
  tokenValidationGroup(params)
  userAddressValidationGroup(params)
})

const tokenBalancesValidationSuite = createValidationSuite((params: UserChainParams) => {
  chainValidationGroup(params)
  userAddressValidationGroup(params)
})

export const isValidTokenBalance = (params: FieldsOf<TokenBalanceQuery>): params is TokenBalanceQuery =>
  isEmpty(validate(tokenBalanceValidationSuite, params))

export const isValidTokenBalances = (params: UserChainParams) => isEmpty(validate(tokenBalancesValidationSuite, params))
