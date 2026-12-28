import { useCallback } from 'react'
import { useConfig } from 'wagmi'
import { formatTokenAmounts } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { useMarketMutation } from '@/llamalend/mutations/useMarketMutation'
import { fetchCreateLoanIsApproved } from '@/llamalend/queries/create-loan/create-loan-approved.query'
import { fetchCreateLoanControllerApproval } from '@/llamalend/queries/create-loan/create-loan-controller-approval.query'
import { getCreateLoanImplementation } from '@/llamalend/queries/create-loan/create-loan-query.helpers'
import { createLoanQueryValidationSuite } from '@/llamalend/queries/validation/borrow.validation'
import type { IChainId as LlamaChainId, INetworkName as LlamaNetworkId } from '@curvefi/llamalend-api/lib/interfaces'
import { parseMutationRoute } from '@evm-ui/queries/router-api/utils'
import { waitForApproval } from '@evm-ui/utils'
import type { Address, Hex } from '@primitives/address.utils'
import type { RouteProvider } from '@primitives/router.utils'
import { t } from '@ui/lib/i18n'
import type { CreateLoanForm, CreateLoanFormQuery } from '../features/borrow/types'

type CreateLoanMutationContext = { chainId: LlamaChainId; marketId: string | undefined }

export type CreateLoanMutation = Omit<CreateLoanFormQuery, keyof CreateLoanMutationContext>

export type CreateLoanOptions = {
  marketId: string | undefined
  network: { blockchainId: LlamaNetworkId; chainId: LlamaChainId }
  onReset: () => void
  userAddress: Address | undefined
  allowedRouteProviders: readonly RouteProvider[] | undefined
}

const approve = async (market: MarketTemplate, { userCollateral, leverageEnabled }: CreateLoanMutation) => {
  const [type, impl] = getCreateLoanImplementation(market.id, leverageEnabled)
  switch (type) {
    case 'zapV2':
      return (await impl.createLoanApprove({ userCollateral })) as Address[]
    case 'zapV0':
    case 'unleveraged':
      return (await impl.createLoanApprove(userCollateral)) as Address[]
  }
}

const create = async (
  market: MarketTemplate,
  { debt, userCollateral, leverageEnabled, range, slippage, routeId }: CreateLoanMutation,
) => {
  const [type, impl] = getCreateLoanImplementation(market, leverageEnabled)
  switch (type) {
    case 'zapV2':
      return (await impl.createLoan({
        userCollateral,
        debt,
        range,
        ...parseMutationRoute(market, { routeId, slippage, isRepay: false }),
      })) as Address
    case 'zapV0':
      return (await impl.createLoan(userCollateral, debt, range, +slippage)) as Address
    case 'unleveraged':
      return (await impl.createLoan(userCollateral, debt, range)) as Address
  }
}

export const useCreateLoanMutation = ({
  network,
  network: { chainId },
  marketId,
  userAddress,
  allowedRouteProviders,
  ...props
}: CreateLoanOptions) => {
  const config = useConfig()

  const { mutate, error, isPending } = useMarketMutation<CreateLoanMutation>({
    network,
    isLoanAction: true,
    marketId,
    mutationKey: [{ chainId, marketId, userAddress, name: 'createLoan' }] as const,
    mutationFn: async (variables, { market, userAddress: walletAddress }) => {
      const params = { ...variables, chainId, marketId }
      await waitForApproval({
        isApproved: () =>
          fetchCreateLoanControllerApproval({ ...params, userAddress: walletAddress }, { staleTime: 0 }),
        onApprove: async () => (await market.leverageZapV2.setControllerApproval()) as Hex[],
        message: t`Approved leverage delegation`,
        config,
      })
      await waitForApproval({
        isApproved: async () => await fetchCreateLoanIsApproved(params, { staleTime: 0 }),
        onApprove: () => approve(market, variables),
        message: t`Approved loan creation`,
        config,
      })
      return { hash: await create(market, variables) }
    },
    validationSuite: createLoanQueryValidationSuite({ requireDebt: true, allowedRouteProviders }),
    pendingMessage: (mutation, { market }) => t`Creating loan... ${formatTokenAmounts(market, mutation)}`,
    successMessage: (mutation, { market }) => t`Loan created! ${formatTokenAmounts(market, mutation)}`,
    ...props,
  })

  const onSubmit = useCallback((data: CreateLoanForm) => mutate(data as CreateLoanMutation), [mutate])

  return { onSubmit, error, isPending }
}
