import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { TEST_ADDRESS } from '@cy/support/helpers/llamalend/mock-loan-test-data'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import type { createWithdrawScenario } from '@cy/support/helpers/llamalend/scenario/mocked/supply-withdraw.mocks'
import {
  checkSupplyActionInfoValues,
  checkSupplyFormReset,
  checkSupplyInputValidation,
  checkSupplySubmitButtonText,
  getSupplyInputBalanceValueAttr,
  selectMaxSupplyInput,
} from '@cy/support/helpers/llamalend/supply/supply.helpers'
import { submitWithdrawForm, writeWithdrawForm } from '@cy/support/helpers/llamalend/supply/withdraw.helpers'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { Chain } from '@primitives/network.utils'
import { queryClient } from '@ui/features/queries/query-client'

const chainId = Chain.Ethereum
const testCases: (Omit<Parameters<typeof createWithdrawScenario>[0], 'chainId'> & {
  title: string
  validate?: boolean
})[] = [
  { title: 'validates amounts and withdraws partial assets', validate: true },
  { title: 'redeems the exact share balance with Max', useMax: true },
  { title: 'withdraws assets at the liquidity-limited Max', useMax: true, liquidityLimited: true, validate: true },
  {
    title: 'uses maxWithdraw when it differs from converted shares',
    useMax: true,
    liquidityLimited: true,
    maxWithdrawBelowShareValue: true,
  },
  { title: 'requires unstaking when only staked shares remain', depositedShares: '0' },
]

describe('WithdrawForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  it('blocks Max and direct submission when maxRedeem fails', () => {
    const scenario = setupMockedScenario('withdraw', { chainId, useMax: true })
    const { market, expected, assert } = scenario
    const error = new Error('maxRedeem failed')
    cy.mount(<LlamalendFormTest scenario={scenario} form="withdraw" />)

    getSupplyInputBalanceValueAttr(scenario, { type: 'withdraw' }).should('equal', expected.max)
    selectMaxSupplyInput(scenario, { type: 'withdraw' })
    cy.get('[data-testid="supply-withdraw-submit-button"]').should('not.be.disabled')
    cy.then(() =>
      queryClient
        .getQueryCache()
        .find({ queryKey: [{ name: 'maxRedeem', chainId, marketId: market.id, userAddress: TEST_ADDRESS }] })!
        .setState({ data: undefined, status: 'error', error }),
    )
    cy.get('[data-testid="loan-alert-error-message"]').should('contain.text', error.message)
    cy.get('[data-testid="supply-withdraw-submit-button"]')
      .should('not.have.class', 'MuiButton-loading')
      .and('be.disabled')
      .closest('form')
      .submit()
    cy.then(assert.blocked)
  })

  testCases.forEach(({ title, validate, useMax = false, ...options }) => {
    it(title, () => {
      const scenario = setupMockedScenario('withdraw', { chainId, useMax, ...options })
      const { input, expected, assert } = scenario
      cy.mount(<LlamalendFormTest scenario={scenario} form="withdraw" />)

      getSupplyInputBalanceValueAttr(scenario, { type: 'withdraw' }).should('equal', expected.max)
      if (expected.max === '0') {
        cy.contains('[role="alert"]', 'Unstake required').should('be.visible')
        writeWithdrawForm({ amount: input.amount })
        cy.get('[data-testid="supply-withdraw-submit-button"]').should('be.disabled')
        cy.then(assert.blocked)
        return
      }
      if (validate) {
        checkSupplyInputValidation({ type: 'withdraw', max: expected.max })
        cy.then(assert.blocked)
      }
      if (useMax) selectMaxSupplyInput(scenario, { type: 'withdraw' })
      else writeWithdrawForm({ amount: input.amount })
      checkSupplyActionInfoValues(scenario, expected.actionInfo)
      checkSupplySubmitButtonText(scenario, { type: 'withdraw', buttonText: expected.buttonText })
      cy.then(assert.beforeSubmit)
      submitWithdrawForm(scenario).then(assert.afterSubmit)
      checkSupplyFormReset({ type: 'withdraw' })
    })
  })
})
