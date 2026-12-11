import { getMarket, isMintMarket } from '@/llamalend/llama.utils'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { waitFor } from '@primitives/promise.utils'
import type { RpcScenario } from '../../types'

/** The loan no longer exists on the fork */
export const assertPositionClosed = ({ market, userAddress }: RpcScenario) =>
  cy.then(TIMEOUTS['tenderly.contractRead'], () =>
    waitFor(async () => {
      const llamaMarket = getMarket(market.id)
      const exists = isMintMarket(llamaMarket)
        ? await llamaMarket.loanExists(userAddress)
        : await llamaMarket.userPosition.userLoanExists(userAddress)
      if (!exists) return true
      console.warn(`Loan of ${userAddress} in ${market.id} still exists`)
    }, TIMEOUTS['tenderly.contractRead']),
  )
