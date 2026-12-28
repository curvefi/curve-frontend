import { useSwapQuote } from '@/stellar/queries/swap/swap-quote.query'
import { combineQueries } from '@ui/features/queries/combine'
import { constQ, q } from '@ui/features/queries/util'
import { decimalDiv } from '@ui/lib/decimal'
import type { SwapFormQuery } from './types'

/** Resolve the input amount and its expected output using both quote directions. */
export function useQuoteQueries(params: SwapFormQuery) {
  const { editedSide } = params
  const inverseQuote = useSwapQuote(params, editedSide === 'receive')
  const inputAmount = { pay: constQ(params.inputAmount), receive: q(inverseQuote) }[editedSide]
  // get_dx is approximate: use get_dy for the output this input will actually buy.
  const forwardQuote = useSwapQuote({ ...params, inputAmount, editedSide: 'pay' })
  const expectedOutput = combineQueries([inputAmount, forwardQuote], (_, output) => output)
  return {
    inputAmount,
    expectedOutput,
    exchangeRate: combineQueries([inputAmount, expectedOutput], (input, output) => decimalDiv(output, input)),
  }
}
