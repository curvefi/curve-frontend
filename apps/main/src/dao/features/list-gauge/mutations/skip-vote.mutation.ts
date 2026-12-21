import { getAddress, parseUnits } from 'viem'
import { mainnet } from 'viem/chains'
import { useConfig } from 'wagmi'
import { abi as gaugeListerAbi } from '@/dao/abis/CurveGaugeLister'
import { invalidateGauges } from '@/dao/queries/gauges.query'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import { approve, fetchHasEnoughAllowance } from '@evm-ui/queries/allowance.query'
import { useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import { CRVUSD, GAUGE_LISTER, waitForApproval } from '@evm-ui/utils'
import { t } from '@ui/lib/i18n'
import { writeContract } from '@wagmi/core'
import { invalidateGaugeListing } from '../queries/gauge-listing.query'
import type { SkipVoteForm, SkipVoteMutation } from '../types'
import { skipVoteValidationSuite } from '../validation/skip-vote.validation'

export const useSkipVoteMutation = ({ onReset }: { onReset: () => void }) => {
  const config = useConfig()
  const chainId = mainnet.id

  const { mutate, isPending, isSuccess } = useEvmMutation<SkipVoteMutation>({
    mutationKey: [{ chainId, name: 'list-gauge' }],
    mutationFn: async ({ gaugeAddress, listing }, { wallet: { address: userAddress } }) => {
      const amount = parseUnits(listing.fee, CRVUSD.decimals)
      const approval = { chainId, userAddress, tokenAddress: CRVUSD.address, spenderAddress: GAUGE_LISTER, amount }
      const approved = await waitForApproval({
        config,
        isApproved: () => fetchHasEnoughAllowance(config, approval),
        onApprove: () => approve(config, approval),
        message: t`Approved crvUSD for gauge listing`,
      })

      // If the user rejects the second transaction, the next attempt only needs to list and thus button label needs an update.
      if (approved) void invalidateGaugeListing({ userAddress }, { partial: true })

      const hash = await writeContract(config, {
        chainId,
        account: userAddress,
        address: GAUGE_LISTER,
        abi: gaugeListerAbi,
        functionName: 'listGauge',
        args: [getAddress(gaugeAddress)],
      })
      return { hash }
    },
    validationSuite: skipVoteValidationSuite,
    validationParams: {},
    pendingMessage: () => t`Listing gauge...`,
    successMessage: () => t`Gauge listed`,
    onReset,
    syncWithChain: (_data, _receipt, _variables, { wallet: { address: userAddress } }) =>
      Promise.all([
        invalidateGaugeListing({}, { partial: true }),
        invalidateGauges({}),
        invalidateTokenBalances(config, { chainId, userAddress, tokenAddresses: [CRVUSD.address] }),
      ]),
  })

  const onSubmit = (form: SkipVoteForm) => mutate(form as SkipVoteMutation)
  return { onSubmit, isPending, isSuccess }
}
