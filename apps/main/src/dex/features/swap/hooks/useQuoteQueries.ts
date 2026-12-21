import { useSwapQuote } from '@/dex/queries/swap/swap-quote.query'
import type { SwapValues } from '@ui/features/pool-forms/swap/swap-form.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { constQ, q } from '@ui/features/queries/util'
import { decimalDiv } from '@ui/lib/decimal'
import type { SwapQuoteParams } from '../types'

export const useQuoteQueries = (params: SwapValues & SwapQuoteParams) => {
  const { editedSide } = params
  const inverse = useSwapQuote(params, editedSide === 'receive')
  const inputAmount = { pay: constQ(params.inputAmount), receive: q(inverse) }[editedSide]
  // Verify the inverse result using the output this input will actually buy.
  const forward = useSwapQuote({ ...params, editedSide: 'pay', inputAmount })
  const expectedOutput = combineQueries([forward, inputAmount], out => out)
  return { inputAmount, expectedOutput, exchangeRate: combineQueries([expectedOutput, inputAmount], decimalDiv) }
}
