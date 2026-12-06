import { BigNumber } from 'bignumber.js'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { getLib } from '@evm-ui/features/connect-wallet'
import { MarketType } from '@evm-ui/types/market'
import type { Decimal } from '@primitives/decimal.utils'
import { waitFor } from '@primitives/promise.utils'
import { getMarketType } from '../../../kinds'
import type { RpcScenario } from '../../types'

/**
 * The lend markets have a memoize() around the userState function that we cannot control from the outside.
 * This leads to the borrow more form detecting maxDebt=0 during the first render. It needs to be recalled once the user state is updated.
 * The proper fix is here: https://github.com/curvefi/curve-llamalend.js/pull/86
 */
const waitUntilLendMarketUpdated = ({ market }: RpcScenario, expectedDebt: Decimal) => {
  if (getMarketType(market) !== MarketType.Lend) return // mint markets don't have cache
  cy.then(TIMEOUTS['tenderly.contractRead'], () =>
    waitFor(async () => {
      const state = await getLib('llamaApi')?.getLendMarket(market.id).userPosition.userState()
      if (state && BigNumber(expectedDebt).isEqualTo(state.debt)) return true
      console.warn(`Lend market ${market.id} debt not updated to ${expectedDebt} yet (state=${JSON.stringify(state)})`)
    }, TIMEOUTS['tenderly.contractRead']),
  )
}

/** The loan exists on the fork with the borrowed debt */
export const assertLoanCreated = (scenario: RpcScenario, { debt }: { debt: Decimal }) => {
  cy.get('@onPricesUpdated').should('have.been.called')
  waitUntilLendMarketUpdated(scenario, debt)
}
