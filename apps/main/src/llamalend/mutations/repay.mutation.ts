import { useCallback } from 'react'
import { useConfig } from 'wagmi'
import { formatTokenAmounts } from '@/llamalend/llama.utils'
import type { LoanFormContext, MarketTemplate } from '@/llamalend/llamalend.types'
import { useMarketMutation } from '@/llamalend/mutations/useMarketMutation'
import { getLoanImplementation } from '@/llamalend/queries/market/market.query-helpers'
import { fetchRepayControllerApproval } from '@/llamalend/queries/repay/repay-controller-approval.query'
import { fetchRepayIsApproved } from '@/llamalend/queries/repay/repay-is-approved.query'
import {
  getRepayImplementation,
  isFullRepayFromDebtToken,
  NO_USER_COLLATERAL,
} from '@/llamalend/queries/repay/repay-query.helpers'
import type { RepayFormData, RepayMutation, RepaySubmission } from '@/llamalend/queries/validation/repay.types'
import { repayValidationSuite } from '@/llamalend/queries/validation/repay.validation'
import type { IChainId as LlamaChainId, INetworkName as LlamaNetworkId } from '@curvefi/llamalend-api/lib/interfaces'
import { parseMutationRoute } from '@evm-ui/queries/router-api/utils'
import { waitForApproval } from '@evm-ui/utils'
import type { Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'

type RepayOptions = {
  network: { blockchainId: LlamaNetworkId; chainId: LlamaChainId }
  onReset: () => void
  context: LoanFormContext
}

const approveRepay = async (
  market: MarketTemplate,
  { stateCollateral = '0', userBorrowed = '0', isFull, routeId, slippage }: RepayMutation,
) => {
  if (isFullRepayFromDebtToken(isFull, stateCollateral)) {
    return (await getLoanImplementation(market).fullRepayApprove()) as Hex[]
  }
  const [type, impl] = getRepayImplementation(market.id, { stateCollateral, userBorrowed, routeId, slippage })
  switch (type) {
    case 'zapV2':
    case 'deleverage':
      return [] // no approve needed, paying from state
    case 'unleveragedMint':
      return (await impl.repayApprove(userBorrowed)) as Hex[]
    case 'unleveragedLend':
      return (await impl.repayApprove(userBorrowed)) as Hex[]
  }
}

const repay = async (
  market: MarketTemplate,
  { stateCollateral = '0', userBorrowed = '0', isFull, slippage, routeId }: RepayMutation,
): Promise<Hex> => {
  if (isFullRepayFromDebtToken(isFull, stateCollateral)) {
    return (await getLoanImplementation(market).fullRepay()) as Hex
  }
  const [type, impl] = getRepayImplementation(market, { stateCollateral, userBorrowed, routeId, slippage })
  switch (type) {
    case 'zapV2':
      return (await impl.repay({
        stateCollateral,
        ...NO_USER_COLLATERAL,
        ...parseMutationRoute(market, { routeId, slippage, isRepay: true }),
      })) as Hex
    case 'deleverage':
      return (await impl.repay(stateCollateral, +slippage)) as Hex
    case 'unleveragedMint':
      return (await impl.repay(userBorrowed)) as Hex
    case 'unleveragedLend':
      return (await impl.repay({ debt: userBorrowed })) as Hex
  }
}

export const useRepayMutation = (options: RepayOptions) => {
  const config = useConfig()
  const { chainId, marketId, userAddress, allowedRouteProviders } = options.context
  const { mutate, error, isPending } = useMarketMutation<RepaySubmission, LoanFormContext>({
    ...options,
    isLoanAction: true,
    mutationKey: [{ chainId, marketId, userAddress, name: 'repay' }] as const,
    mutationFn: async (variables, { market }) => {
      await waitForApproval({
        isApproved: () => fetchRepayControllerApproval(variables, { staleTime: 0 }),
        onApprove: async () => (await market.leverageZapV2.setControllerApproval()) as Hex[],
        message: t`Approved leverage delegation`,
        config,
      })
      await waitForApproval({
        isApproved: async () => await fetchRepayIsApproved(variables, { staleTime: 0 }),
        onApprove: async () => await approveRepay(market, variables),
        message: t`Approved repayment`,
        config,
      })
      return { hash: await repay(market, variables) }
    },
    validationSuite: repayValidationSuite({
      requireLeverageSupported: false,
      validateMax: true,
      allowedRouteProviders,
    }),
    pendingMessage: (mutation, { market }) => t`Repaying loan... ${formatTokenAmounts(market, mutation)}`,
    successMessage: (mutation, { market }) => t`Loan repaid! ${formatTokenAmounts(market, mutation)}`,
  })

  const onSubmit = useCallback(
    // eslint-disable-next-line @typescript-eslint/require-await -- Existing violation before enabling this rule.
    async ({ userBorrowed = '0', isFull, ...form }: RepayFormData) =>
      mutate({ ...form, isFull, userBorrowed } as RepaySubmission),
    [mutate],
  )

  return { onSubmit, mutate, error, isPending }
}
