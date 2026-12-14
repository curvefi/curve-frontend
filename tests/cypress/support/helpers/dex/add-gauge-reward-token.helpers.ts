import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Address } from '@primitives/address.utils'
import { rewardButton, submitGaugeRewardForm } from './gauge-management.helpers'

const distributorInput = () => cy.get('[data-testid="add-reward-distributor-input"]', TIMEOUTS['ui.render'])

export const writeRewardDistributor = (distributorId: Address) => distributorInput().clear().type(distributorId).blur()

export const checkRewardDistributorValidation = () => {
  distributorInput().clear().type('invalid').blur()
  cy.contains('Invalid address').should('be.visible')
  rewardButton('add').should('be.disabled')
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
}

export const submitAddRewardTokenForm = ({ isMocked = false }: { isMocked?: boolean } = {}) =>
  submitGaugeRewardForm({ form: 'add', message: 'Added reward token', isMocked })
