import { useCallback } from 'react'
import { useConfig } from 'wagmi'
import { formatTokenAmounts } from '@/llamalend/llama.utils'
import type { LoanFormContext, MarketTemplate } from '@/llamalend/llamalend.types'
import { useMarketMutation } from '@/llamalend/mutations/useMarketMutation'
import { fetchBorrowMoreControllerApproval } from '@/llamalend/queries/borrow-more/borrow-more-controller-approval.query'
import { fetchBorrowMoreIsApproved } from '@/llamalend/queries/borrow-more/borrow-more-is-approved.query'
import {
  getBorrowMoreImplementation,
  getBorrowMoreImplementationArgs,
} from '@/llamalend/queries/borrow-more/borrow-more-query.helpers'
import {
  type BorrowMoreForm,
  type BorrowMoreMutation,
  borrowMoreMutationValidationSuite,
  type CompleteBorrowMoreForm,
} from '@/llamalend/queries/validation/borrow-more.validation'
import type { IChainId as LlamaChainId, INetworkName as LlamaNetworkId } from '@curvefi/llamalend-api/lib/interfaces'
import { waitForApproval } from '@evm-ui/utils'
import type { Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'

type BorrowMoreOptions = {
  network: { blockchainId: LlamaNetworkId; chainId: LlamaChainId }
  onReset: () => void
  context: LoanFormContext
}

const approveBorrowMore = async (
  market: MarketTemplate,
  { userCollateral = '0', leverageEnabled }: BorrowMoreMutation,
): Promise<Hex[]> => {
  const [type, impl] = getBorrowMoreImplementation(market.id, leverageEnabled)
  switch (type) {
    case 'zapV2':
      return (await impl.borrowMoreApprove({ userCollateral })) as Hex[]
    case 'unleveraged':
      return (await impl.borrowMoreApprove(userCollateral)) as Hex[]
  }
}

const borrowMore = async (
  market: MarketTemplate,
  { userCollateral = '0', userBorrowed = '0', debt = '0', slippage, leverageEnabled, routeId }: BorrowMoreMutation,
): Promise<Hex> => {
  const [type, impl, args] = getBorrowMoreImplementationArgs(market.id, {
    userCollateral,
    userBorrowed,
    debt,
    leverageEnabled,
    routeId,
    slippage,
  })
  switch (type) {
    case 'zapV2':
      return (await impl.borrowMore(...args)) as Hex
    case 'unleveraged':
      return (await impl.borrowMore(...args)) as Hex
  }
}

export const useBorrowMoreMutation = (options: BorrowMoreOptions) => {
  const config = useConfig()
  const { chainId, marketId, userAddress, allowedRouteProviders } = options.context
  const { mutate, error, isPending } = useMarketMutation<CompleteBorrowMoreForm, LoanFormContext>({
    ...options,
    isLoanAction: true,
    mutationKey: [{ chainId, marketId, userAddress, name: 'borrowMore' }] as const,
    mutationFn: async (variables, { market }) => {
      await waitForApproval({
        isApproved: () => fetchBorrowMoreControllerApproval(variables, { staleTime: 0 }),
        onApprove: async () => (await market.leverageZapV2.setControllerApproval()) as Hex[],
        message: t`Approved leverage delegation`,
        config,
      })
      await waitForApproval({
        isApproved: async () => await fetchBorrowMoreIsApproved(variables, { staleTime: 0 }),
        onApprove: async () => await approveBorrowMore(market, variables),
        message: t`Approved borrow more`,
        config,
      })
      return { hash: await borrowMore(market, variables) }
    },
    validationSuite: borrowMoreMutationValidationSuite(allowedRouteProviders),
    pendingMessage: (mutation, { market }) => t`Borrowing more... ${formatTokenAmounts(market, mutation)}`,
    successMessage: (mutation, { market }) => t`Borrowed more! ${formatTokenAmounts(market, mutation)}`,
  })

  const onSubmit = useCallback((form: BorrowMoreForm) => mutate(form as CompleteBorrowMoreForm), [mutate])

  return { onSubmit, mutate, error, isPending }
}
