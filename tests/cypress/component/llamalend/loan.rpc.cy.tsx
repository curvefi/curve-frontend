import { oneBool } from '@cy/support/generators'
import { getLeverageToggle } from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import { getMarketLeverage, getRunLoanKinds, isRunLeveraged } from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { getMarketTitle, oneLoanTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { setupRpcScenario } from '@cy/support/helpers/llamalend/scenario/rpc'
import { getLoanFlowSteps } from '@cy/support/helpers/llamalend/scenario/rpc/loan-flow'
import { skipTestsAfterFailure } from '@cy/support/ui'

/**
 * Use one API mode because LlamaLend price caches are shared across generated market instances. Mixing API modes
 * lets earlier online markets warm the cache, making later offline assertions order-dependent.
 * */
const HAS_API = oneBool()

getRunLoanKinds().forEach(kind => {
  const market = oneLoanTestMarket(kind)
  const leverage = !!getMarketLeverage(market)
  describe(`${kind}, leverage ${getLeverageToggle(leverage, leverage && isRunLeveraged())}: ${getMarketTitle(market)}`, () => {
    skipTestsAfterFailure() // each step starts from the loan the previous one left

    const scenario = setupRpcScenario({ name: 'loan-flow', market, hasApi: HAS_API })

    getLoanFlowSteps(market).forEach(step => {
      it(step.title, () => {
        cy.mount(<LlamalendFormTest scenario={scenario} form={step.form} />)
        step.write(scenario)
        step.checkDetails(scenario)
        step.submit(scenario)
        step.assert(scenario)
      })
    })
  })
})
