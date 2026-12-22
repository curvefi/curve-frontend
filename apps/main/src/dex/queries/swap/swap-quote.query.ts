import { swapQuoteValidationSuite } from '@/dex/features/swap/swap.validation'
import type { SwapQuoteParams, SwapQuoteQuery } from '@/dex/features/swap/types'
import { getPool } from '@/dex/pool.utils'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe } from '@primitives/objects.utils'
import { wrappedMethod } from '@ui/features/pool-forms/pool-form.utils'
import { SWAP_FIELDS } from '@ui/features/pool-forms/swap/swap-form.utils'

export const { useQuery: useSwapQuote, invalidate: invalidateSwapQuote } = hydratedQueryFactory({
  queryKey: ({
    chainId,
    poolAddress,
    isWrapped,
    fromIndex,
    toIndex,
    decimals,
    editedSide,
    inputAmount,
    outputAmount,
    maxOutput,
  }: SwapQuoteParams) =>
    ({
      name: 'swapQuote',
      chainId,
      poolAddress,
      isWrapped,
      fromIndex,
      toIndex,
      decimals,
      editedSide,
      ...maybe(editedSide, side => ({ pay: { inputAmount }, receive: { outputAmount, maxOutput } })[side]),
    }) as const,
  queryFn: async ({ poolAddress, isWrapped, fromIndex, toIndex, editedSide, ...amounts }: SwapQuoteQuery) =>
    (await getPool(poolAddress)[
      `swap${wrappedMethod(isWrapped)}${({ pay: 'Expected', receive: 'Required' } as const)[editedSide]}`
    ](fromIndex, toIndex, amounts[SWAP_FIELDS[editedSide].amountField]!)) as Decimal,
  category: 'dex.swap',
  validationSuite: swapQuoteValidationSuite,
})
