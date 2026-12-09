import {
  checkSupplyActionInfoValues,
  checkSupplyAlert,
  checkSupplyFormReset,
  checkSupplyInputValidation,
  checkSupplySubmitButtonText,
  getSupplyInputBalanceValueAttr,
  selectMaxSupplyInput,
} from '@cy/support/helpers/llamalend/forms/supply/supply.helpers'
import { submitUnstakeForm, writeUnstakeForm } from '@cy/support/helpers/llamalend/forms/supply/unstake.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'

const testCases = [
  { title: 'validates amounts, fills and submits', useMax: false },
  { title: 'unstakes the exact share balance with Max', useMax: true },
]

describe('UnstakeForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ title, useMax }) => {
    it(title, () => {
      const scenario = setupMockedScenario('unstake', { useMax })
      const { input, expected, assert } = scenario
      cy.mount(<LlamalendFormTest scenario={scenario} form="unstake" />)

      checkSupplyAlert('alert-unstake-only')
      getSupplyInputBalanceValueAttr(scenario, { type: 'unstake' }).should('equal', expected.max)
      if (useMax) {
        selectMaxSupplyInput(scenario, { type: 'unstake' })
      } else {
        checkSupplyInputValidation({ type: 'unstake', max: expected.max })
        cy.then(assert.blocked)
        writeUnstakeForm({ assets: input.amount })
      }
      checkSupplyActionInfoValues(scenario, expected.actionInfo)
      checkSupplySubmitButtonText(scenario, { type: 'unstake', buttonText: 'Unstake' })
      cy.then(assert.beforeSubmit)
      submitUnstakeForm(scenario).then(assert.afterSubmit)
      checkSupplyFormReset({ type: 'unstake' })
    })
  })
})
