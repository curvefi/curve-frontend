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
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases = [
  { isFull: false, title: 'corrects an excessive amount and partially withdraws', buttonText: 'Withdraw' },
  { isFull: true, title: 'selects Max and redeems the full balance', buttonText: 'Redeem' },
] as const

describe('ScrvUsdWithdrawForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ isFull, title, buttonText }) => {
    it(title, () => {
      const scenario = setupMockedScenario('scrvusd-withdraw', { chainId, isFull })
      const { input, expected, assert } = scenario

      cy.mount(<LlamalendFormTest scenario={scenario} form="scrvusd-withdraw" />)

      checkScrvUsdFormReset('withdraw')
      if (isFull) {
        readScrvUsdWithdrawBalance(scenario).should('equal', input.amount)
        selectMaxScrvUsdWithdraw()
      } else {
        writeInvalidThenValidScrvUsdWithdraw({ invalidAmount: input.invalidAmount, validAmount: input.amount })
      }
      checkScrvUsdActionInfoValues(scenario, { type: 'withdraw', ...expected.actionInfo })
      checkScrvUsdSubmitButton(scenario, { type: 'withdraw', buttonText })

      cy.then(assert.beforeSubmit)
      submitScrvUsdWithdrawForm(scenario, { buttonText }).then(assert.afterSubmit)
      checkScrvUsdFormReset('withdraw')
      readScrvUsdWithdrawBalance(scenario).should('equal', expected.remainingBalance)
    })
  })
})
