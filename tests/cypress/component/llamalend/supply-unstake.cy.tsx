import { UnstakeForm } from '@/llamalend/features/supply/components/UnstakeForm'
import { MockLoanTestWrapper } from '@cy/support/helpers/llamalend/MockLoanTestWrapper'
import { createUnstakeScenario } from '@cy/support/helpers/llamalend/mocks/supply-unstake.mocks'
import {
  checkSupplyActionInfoValues,
  checkSupplyAlert,
  checkSupplyFormReset,
  checkSupplyInputValidation,
  checkSupplySubmitButtonText,
  getSupplyInputBalanceValueAttr,
  selectMaxSupplyInput,
} from '@cy/support/helpers/llamalend/supply/supply.helpers'
import { submitUnstakeForm, writeUnstakeForm } from '@cy/support/helpers/llamalend/supply/unstake.helpers'
import {
  llamaNetworks,
  setupMockedLlamalendComponentTest,
  setGasInfo,
  setLlamaApi,
} from '@cy/support/helpers/llamalend/test-context.helpers'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases = [
  { title: 'validates amounts, fills and submits', isFull: false },
  { title: 'unstakes the exact share balance with Max', isFull: true },
]

describe('UnstakeForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ title, isFull }) => {
    it(title, () => {
      const { input, market, llamaApi, expected, assertPreSubmit, assertSubmit, assertBlocked } = createUnstakeScenario(
        { chainId, isFull },
      )
      setLlamaApi(llamaApi)
      setGasInfo({ chainId })
      cy.mount(
        <MockLoanTestWrapper llamaApi={llamaApi} market={market}>
          <UnstakeForm networks={llamaNetworks} />
        </MockLoanTestWrapper>,
      )

      checkSupplyAlert('alert-unstake-only')
      getSupplyInputBalanceValueAttr({ type: 'unstake', isMocked: true }).should('equal', expected.max)
      if (isFull) {
        selectMaxSupplyInput({ type: 'unstake', isMocked: true })
      } else {
        checkSupplyInputValidation({ type: 'unstake', max: expected.max })
        cy.then(assertBlocked)
        writeUnstakeForm({ assets: input.amount })
      }
      checkSupplyActionInfoValues({ ...expected.actionInfo, isMocked: true })
      checkSupplySubmitButtonText({ type: 'unstake', buttonText: 'Unstake', isMocked: true })
      cy.then(assertPreSubmit)
      submitUnstakeForm({ isMocked: true }).then(assertSubmit)
      checkSupplyFormReset({ type: 'unstake' })
    })
  })
})
