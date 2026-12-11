import {
  checkScrvUsdActionInfoValues,
  checkScrvUsdFormReset,
  checkScrvUsdSubmitButton,
  readScrvUsdWithdrawBalance,
  selectMaxScrvUsdWithdraw,
  submitScrvUsdWithdrawForm,
  writeInvalidThenValidScrvUsdWithdraw,
} from '@cy/support/helpers/llamalend/forms/scrvusd.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'

const testCases = [
  { useMax: false, title: 'corrects an excessive amount and partially withdraws' },
  { useMax: true, title: 'selects Max and redeems the full balance' },
] as const

describe('ScrvUsdWithdrawForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ useMax, title }) => {
    it(title, () => {
      const scenario = setupMockedScenario('scrvusd-withdraw', { useMax })
      const { input, expected, assert } = scenario

      cy.mount(<LlamalendFormTest scenario={scenario} form="scrvusd-withdraw" />)

      checkScrvUsdFormReset('withdraw')
      if (useMax) {
        readScrvUsdWithdrawBalance(scenario).should('equal', input.amount)
        selectMaxScrvUsdWithdraw()
      } else {
        writeInvalidThenValidScrvUsdWithdraw({ invalidAmount: input.invalidAmount, validAmount: input.amount })
      }
      checkScrvUsdActionInfoValues(scenario, { type: 'withdraw', ...expected.actionInfo })
      checkScrvUsdSubmitButton(scenario, { type: 'withdraw', buttonText: expected.buttonText })

      cy.then(assert.beforeSubmit)
      submitScrvUsdWithdrawForm(scenario, { buttonText: expected.buttonText }).then(assert.afterSubmit)
      checkScrvUsdFormReset('withdraw')
      readScrvUsdWithdrawBalance(scenario).should('equal', expected.remainingBalance)
    })
  })
})
