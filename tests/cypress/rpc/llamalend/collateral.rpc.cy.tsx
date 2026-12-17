import {
  checkCollateralDetailsLoaded,
  getCollateralInput,
  submitCollateralAddForm,
  submitCollateralRemoveForm,
} from '@cy/support/helpers/llamalend/forms/collateral.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { getMarketTitle, oneLoanTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { setupRpcScenario } from '@cy/support/helpers/llamalend/scenario/rpc'
import { assertCollateralChanged } from '@cy/support/helpers/llamalend/scenario/rpc/assert/collateral'
import { skipTestsAfterFailure } from '@cy/support/ui'
import { MarketType } from '@evm-ui/types/market'
import type { Decimal } from '@primitives/decimal.utils'
import { recordValues } from '@primitives/objects.utils'

const testCases = recordValues(MarketType).map(oneLoanTestMarket)

describe('Collateral forms', () => {
  testCases.forEach(market => {
    const { collateral } = market.loanAmounts
    describe(getMarketTitle(market), () => {
      skipTestsAfterFailure() // the remove collateral test needs the collateral to be added first

      const scenario = setupRpcScenario({ name: 'collateral-integration', market, loan: 'existing' })

      const addAmount = '0.01' as Decimal
      const removeAmount = '0.005' as Decimal
      const collateralAfterAdd: Decimal = `${+collateral + +addAmount}`
      const collateralAfterRemove: Decimal = `${+collateralAfterAdd - +removeAmount}`

      it('adds collateral', () => {
        cy.mount(<LlamalendFormTest scenario={scenario} form="add-collateral" />)

        getCollateralInput('add-collateral-input').type(addAmount)
        checkCollateralDetailsLoaded(scenario, { current: collateral, future: collateralAfterAdd })

        submitCollateralAddForm(scenario)
        assertCollateralChanged(scenario, { input: 'add-collateral-input', collateral: collateralAfterAdd })
      })

      it('removes collateral', () => {
        cy.mount(<LlamalendFormTest scenario={scenario} form="remove-collateral" />)

        getCollateralInput('remove-collateral-input').type(removeAmount)
        checkCollateralDetailsLoaded(scenario, { current: collateralAfterAdd, future: collateralAfterRemove })

        submitCollateralRemoveForm(scenario)
        assertCollateralChanged(scenario, { input: 'remove-collateral-input', collateral: collateralAfterRemove })
      })
    })
  })
})
