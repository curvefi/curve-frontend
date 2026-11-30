import { WithdrawForm } from '@/llamalend/features/supply/components/WithdrawForm'
import { TEST_ADDRESS } from '@cy/support/helpers/llamalend/mock-loan-test-data'
import { MockLoanTestWrapper } from '@cy/support/helpers/llamalend/MockLoanTestWrapper'
import { createWithdrawScenario } from '@cy/support/helpers/llamalend/mocks/supply-withdraw.mocks'
import {
  checkSupplyActionInfoValues,
  checkSupplyFormReset,
  checkSupplyInputValidation,
  checkSupplySubmitButtonText,
  getSupplyInputBalanceValueAttr,
  selectMaxSupplyInput,
} from '@cy/support/helpers/llamalend/supply/supply.helpers'
import { submitWithdrawForm, writeWithdrawForm } from '@cy/support/helpers/llamalend/supply/withdraw.helpers'
import {
  llamaNetworks,
  setupMockedLlamalendComponentTest,
  setGasInfo,
  setLlamaApi,
} from '@cy/support/helpers/llamalend/test-context.helpers'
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
    const { market, llamaApi, expected, assertBlocked } = createWithdrawScenario({ chainId, useMax: true })
    const error = new Error('maxRedeem failed')
    setLlamaApi(llamaApi)
    setGasInfo({ chainId })
    cy.mount(
      <MockLoanTestWrapper llamaApi={llamaApi} market={market}>
        <WithdrawForm networks={llamaNetworks} />
      </MockLoanTestWrapper>,
    )

    getSupplyInputBalanceValueAttr({ type: 'withdraw', isMocked: true }).should('equal', expected.max)
    selectMaxSupplyInput({ type: 'withdraw', isMocked: true })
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
    cy.then(assertBlocked)
  })

  testCases.forEach(({ title, validate, useMax = false, ...options }) => {
    it(title, () => {
      const { input, market, llamaApi, expected, assertPreSubmit, assertSubmit, assertBlocked } =
        createWithdrawScenario({ chainId, useMax, ...options })
      setLlamaApi(llamaApi)
      setGasInfo({ chainId })
      cy.mount(
        <MockLoanTestWrapper llamaApi={llamaApi} market={market}>
          <WithdrawForm networks={llamaNetworks} />
        </MockLoanTestWrapper>,
      )

      getSupplyInputBalanceValueAttr({ type: 'withdraw', isMocked: true }).should('equal', expected.max)
      if (expected.max === '0') {
        cy.contains('[role="alert"]', 'Unstake required').should('be.visible')
        writeWithdrawForm({ amount: input.amount })
        cy.get('[data-testid="supply-withdraw-submit-button"]').should('be.disabled')
        cy.then(assertBlocked)
        return
      }
      if (validate) {
        checkSupplyInputValidation({ type: 'withdraw', max: expected.max })
        cy.then(assertBlocked)
      }
      if (useMax) selectMaxSupplyInput({ type: 'withdraw', isMocked: true })
      else writeWithdrawForm({ amount: input.amount })
      checkSupplyActionInfoValues({ ...expected.actionInfo, isMocked: true })
      checkSupplySubmitButtonText({ type: 'withdraw', buttonText: expected.buttonText, isMocked: true })
      cy.then(assertPreSubmit)
      submitWithdrawForm({ isMocked: true }).then(assertSubmit)
      checkSupplyFormReset({ type: 'withdraw' })
    })
  })
})
