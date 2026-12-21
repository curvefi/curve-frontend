import { useControllerApprovalEstimateGas } from '@/llamalend/queries/controller-approval-gas-estimate.query'
import type { Address } from '@primitives/address.utils'
import { maybe } from '@primitives/objects.utils'
import { q, type Query } from '@ui/features/queries/util'
import { useSwitch } from '@ui/hooks/useSwitch'

/** Asks the user to approve the leverage delegation when the controller isn't approved yet. */
export const useControllerDelegationAction = ({
  chainId,
  userAddress,
  marketId,
  isControllerApproved: { data, error, isLoading },
}: {
  chainId: number
  userAddress: Address | undefined
  marketId: string | undefined
  isControllerApproved: Query<boolean>
}) => {
  const [isOpen, open, close] = useSwitch(false)
  return {
    isRequired: maybe(data, a => !a),
    isOpen,
    open,
    close,
    isLoading,
    error,
    gas: q(useControllerApprovalEstimateGas({ chainId, marketId, userAddress }, isOpen)),
  }
}
