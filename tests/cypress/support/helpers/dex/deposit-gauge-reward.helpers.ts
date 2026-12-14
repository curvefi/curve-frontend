import { TIMEOUTS } from '@cy/support/timeout-categories'
import { checkNoValidationErrors } from '@cy/support/ui'
import type { Decimal } from '@primitives/decimal.utils'
import { decimalSum } from '@ui/lib/decimal'
import { TIME_FRAMES } from '@ui/lib/time'
import { rewardButton, submitGaugeRewardForm } from './gauge-management.helpers'

const depositInput = () => cy.get('[data-testid="deposit-amount"] input[type="text"]', TIMEOUTS['ui.render'])

export const writeDepositRewardForm = ({
  amount,
  epoch,
  useMax = false,
}: {
  amount: Decimal
  epoch: number
  useMax?: boolean
}) => {
  if (useMax) cy.get('[data-testid="deposit-amount"] [data-testid="input-chip-Max"]').click()
  else depositInput().clear().type(amount).blur()
  depositInput().should('have.attr', 'data-value', amount)
  cy.get('[data-testid="deposit-epoch"]').clear()
  cy.get('[data-testid="deposit-epoch"]').type(String(epoch / TIME_FRAMES.WEEK))
  cy.get('[data-testid="deposit-epoch"]').blur()
}

export const checkDepositRewardValidation = ({ max }: { max: Decimal }) => {
  depositInput().should('have.value', '')
  rewardButton('deposit').should('be.disabled')
  ;[
    ['0', 'Amount must be greater than 0'],
    ['-1', 'Amount must be greater than 0'],
    [decimalSum(max, '1'), 'wallet balance'],
  ].forEach(([amount, message]) => {
    depositInput().clear().type(amount).blur()
    cy.get('[data-testid="deposit-amount"] [data-testid="helper-message-error"]').should('contain.text', message)
    rewardButton('deposit').should('be.disabled')
    cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  })
}

export const checkDepositRewardReset = () => {
  depositInput().should('have.value', '')
  cy.get('[data-testid="deposit-epoch"]').should('have.value', '1')
  rewardButton('deposit').should('be.disabled')
  checkNoValidationErrors()
}

export const submitDepositRewardForm = ({ isMocked = false }: { isMocked?: boolean } = {}) =>
  submitGaugeRewardForm({
    form: 'deposit',
    message: 'Deposited reward token',
    approvalMessage: 'Approved deposit reward',
    isMocked,
  })
