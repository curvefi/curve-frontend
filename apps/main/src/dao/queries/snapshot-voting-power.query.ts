import { test } from 'vest'
import { ABI_VECRV } from '@/dao/abis/vecrv'
import { CONTRACT_VECRV } from '@/dao/constants'
import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import type { UserQuery } from '@evm-ui/queries/query-types'
import { userAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { Chain } from '@primitives/network.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'
import { readContract } from '@wagmi/core'

type SnapshotVotingPowerQuery = UserQuery & { blockNumber: number }
type SnapshotVotingPowerParams = FieldsOf<SnapshotVotingPowerQuery>

export const { useQuery: useSnapshotVotingPower } = queryFactory({
  queryKey: ({ userAddress, blockNumber }: SnapshotVotingPowerParams) =>
    ({ name: 'snapshotVotingPower', userAddress, blockNumber }) as const,
  queryFn: async ({ userAddress, blockNumber }: SnapshotVotingPowerQuery) => {
    const votingPower = await readContract(requireWagmiConfig(), {
      chainId: Chain.Ethereum,
      abi: ABI_VECRV,
      address: CONTRACT_VECRV,
      functionName: 'balanceOfAt',
      args: [userAddress, BigInt(blockNumber)],
    })
    return Number(votingPower) / 1e18
  },
  validationSuite: createValidationSuite(({ userAddress, blockNumber }: SnapshotVotingPowerParams) => {
    userAddressValidationGroup({ userAddress })
    test('blockNumber', 'A snapshot block is required', () => {
      enforce(blockNumber).isNumber().condition(Number.isInteger).gte(0)
    })
  }),
  category: 'dao.user',
})
