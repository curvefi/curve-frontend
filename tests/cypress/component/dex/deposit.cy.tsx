import { DepositTab } from '@/dex/features/deposit/components/DepositTab'
import {
  checkPoolDepositFormReset,
  poolDepositInput,
  poolDepositSubmit,
  submitPoolDepositForm,
  writePoolDepositForm,
} from '@cy/support/helpers/dex/deposit.helpers'
import { MockPoolTestWrapper } from '@cy/support/helpers/dex/MockPoolTestWrapper'
import { createDepositScenario } from '@cy/support/helpers/dex/mocks/deposit.mocks'
import { getActionValue } from '@cy/support/helpers/llamalend/action-info.helpers'
import { setupMockedComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import type { Address } from '@primitives/address.utils'
import type { DepositType } from '@ui/features/pool-forms/deposit/deposit-form.utils'
import { constQ } from '@ui/features/queries/util'
import { decimalMultiply, decimalSum } from '@ui/lib/decimal'

const mountDeposit = ({ curve, pool }: ReturnType<typeof createDepositScenario>, type: DepositType = 'advanced') =>
  cy.mount(
    <MockPoolTestWrapper curve={curve} pool={pool}>
      <DepositTab
        type={type}
        maxSlippage="0.5"
        poolAlert={null}
        seed={constQ(false)}
        params={{ network: 'ethereum', poolAddress: pool.address as Address }}
      />
    </MockPoolTestWrapper>,
  )

const testCases: (Parameters<typeof createDepositScenario>[0] & { title: string; validate?: boolean })[] = [
  { title: 'validates amounts, submits and resets (already approved)', validate: true },
  { title: 'approves and submits', approved: false },
  { title: 'preserves balanced proportions on amount edits and Max', balanced: true },
  { title: 'switches tokens and preserves the selected token after deposit', tokenIndex: 1, useMax: true },
  { title: 'applies slippage and restores the default after success', slippage: '1' },
  { title: 'derives seed amounts and deposits wrapped coins', seed: true, wrapped: true },
]

describe('Pool Deposit (mocked)', () => {
  beforeEach(setupMockedComponentTest)

  testCases.forEach(({ title, validate, balanced, tokenIndex = 0, useMax, seed, ...options }) => {
    it(title, () => {
      const scenario = createDepositScenario({ ...options, balanced, tokenIndex, useMax, seed })
      const { coins, input, expected, assertPreSubmit, assertSubmit, assertBlocked } = scenario
      mountDeposit(scenario, tokenIndex ? 'one-coin' : 'advanced')
      poolDepositSubmit().should('be.disabled')

      if (validate) {
        ;[
          ['0', 'Enter an amount to deposit'],
          ['1.0000001', 'Amount exceeds token decimal precision'],
          [decimalSum(expected.max, '1'), 'Insufficient token balance'],
        ].forEach(([amount, error]) => {
          poolDepositInput(coins[0].address).clear().type(amount).blur()
          cy.contains(error).should('be.visible')
          if (+amount) cy.get('[data-testid="loan-form-errors"]').should('not.exist')
          poolDepositSubmit().should('be.disabled').closest('form').submit()
          cy.then(assertBlocked)
        })
      }
      if (balanced) {
        cy.get('[data-testid="pool-deposit-balanced-checkbox"] input').check()
        poolDepositInput(coins[0].address).should('have.attr', 'data-value', input.amounts[0])
        poolDepositInput(coins[0].address).clear().type('2').blur()
        poolDepositInput(coins[1].address).should('have.attr', 'data-value', '4')
        cy.get(`[data-testid="pool-token-input-${coins[1].address}"] [data-testid="input-chip-Max"]`).click()
        poolDepositInput(coins[0].address).should('have.attr', 'data-value', input.amounts[0])
      } else if (tokenIndex) {
        poolDepositInput(coins[0].address).type('1')
        cy.get('[data-testid="deposit-token-select"]').click()
        cy.get(`[data-testid="token-option-${coins[tokenIndex].address}"]`).click()
        poolDepositInput(coins[tokenIndex].address).should('have.value', '')
        poolDepositSubmit().should('be.disabled')
        cy.get('[data-testid="input-chip-Max"]').click()
        poolDepositInput(coins[tokenIndex].address).should('have.attr', 'data-value', input.amounts[tokenIndex])
      } else if (seed) {
        cy.get('[data-testid="pool-deposit-wrapped-checkbox"] input').should('be.checked')
        poolDepositInput(coins[1].address).should('be.disabled')
        poolDepositInput(coins[0].address).type(decimalMultiply(input.amounts[0], '0.5')).blur()
        poolDepositInput(coins[1].address).should('have.attr', 'data-value', input.amounts[0])
        poolDepositInput(coins[0].address).clear().type(input.amounts[0]).blur()
        poolDepositInput(coins[1].address).should('have.attr', 'data-value', input.amounts[1])
      } else {
        writePoolDepositForm(input.amounts, scenario)
      }
      poolDepositSubmit().should('be.enabled')
      cy.get('[data-testid="helper-message-error"]').should('not.exist')
      if (input.slippage !== '0.5') {
        cy.get('[data-testid="slippage-settings-button"]').click()
        cy.get('[data-testid="slippage-input"] input').clear().type(input.slippage)
        cy.get('[data-testid="slippage-save-button"]').click()
      }
      cy.then(assertPreSubmit)
      submitPoolDepositForm().then(assertSubmit)
      checkPoolDepositFormReset((tokenIndex ? [coins[tokenIndex]] : coins).map(coin => coin.address))
      if (balanced) cy.get('[data-testid="pool-deposit-balanced-checkbox"] input').should('be.checked')
      if (input.slippage !== '0.5') {
        getActionValue('borrow-slippage', 'ui.render').should('equal', '0.50%')
      }
    })
  })

  it('blocks direct submission until a quote is available', () => {
    const scenario = createDepositScenario({ delayQuote: true })
    mountDeposit(scenario)
    writePoolDepositForm(scenario.input.amounts, scenario)
    cy.wrap(null).should(scenario.assertQuote)
    poolDepositSubmit().should('be.disabled').closest('form').submit()
    cy.then(scenario.assertBlocked)
    cy.then(scenario.releaseQuote)
    poolDepositSubmit().should('be.enabled')
    submitPoolDepositForm().then(scenario.assertSubmit)
  })

  it('blocks direct submission when a required quote fails', () => {
    const scenario = createDepositScenario()
    mountDeposit(scenario)
    writePoolDepositForm(scenario.input.amounts, scenario)
    poolDepositSubmit().should('be.enabled')
    cy.then(scenario.failQuote)
    cy.contains('Deposit quote unavailable').should('be.visible')
    poolDepositSubmit().should('be.disabled').closest('form').submit()
    cy.then(scenario.assertBlocked)
  })

  it('enforces price-impact blocking on direct submission', () => {
    const scenario = createDepositScenario({ bonus: '-30' })
    mountDeposit(scenario)
    writePoolDepositForm(scenario.input.amounts, scenario)
    cy.get('[data-testid="high-price-impact-alert"]').should('be.visible')
    poolDepositSubmit().should('be.disabled').closest('form').submit()
    cy.then(scenario.assertBlocked)
  })
})
