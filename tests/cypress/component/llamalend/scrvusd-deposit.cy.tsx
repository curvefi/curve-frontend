import {
  checkScrvUsdActionInfoValues,
  checkScrvUsdFormReset,
  checkScrvUsdSubmitButton,
  setScrvUsdInfiniteAllowance,
  submitScrvUsdDepositForm,
  writeInvalidThenValidScrvUsdDeposit,
  writeScrvUsdDepositForm,
} from '@cy/support/helpers/llamalend/forms/scrvusd.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases = [
  { approved: true, title: 'fills and submits an approved deposit' },
  { approved: false, title: 'corrects an excessive amount, approves, and deposits' },
]

describe('ScrvUsdDepositForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ approved, title }) => {
    it(title, () => {
      const scenario = setupMockedScenario('scrvusd-deposit', { chainId, approved })
      const { input, expected, assert } = scenario

      cy.mount(<LlamalendFormTest scenario={scenario} form="scrvusd-deposit" />)

      checkScrvUsdFormReset('deposit')
      if (approved) writeScrvUsdDepositForm({ amount: input.amount })
      else writeInvalidThenValidScrvUsdDeposit({ invalidAmount: input.invalidAmount, validAmount: input.amount })
      setScrvUsdInfiniteAllowance({ approveInfinite: input.approveInfinite })
      checkScrvUsdActionInfoValues(scenario, { type: 'deposit', ...expected.actionInfo })
      checkScrvUsdSubmitButton(scenario, { type: 'deposit', buttonText: approved ? 'Deposit' : 'Approve & Deposit' })

      cy.then(assert.beforeSubmit)
      submitScrvUsdDepositForm(scenario).then(assert.afterSubmit)
      checkScrvUsdFormReset('deposit')
    })
  })
})
