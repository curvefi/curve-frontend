import { submitAndExpectToast, type ToastOptions } from '@cy/support/helpers/toast.helpers'
import { getTimeoutCategory, TIMEOUTS } from '@cy/support/timeout-categories'
import { checkNoValidationErrors } from '@cy/support/ui'

type RewardFormType = 'add' | 'deposit'

export const rewardButton = (form: RewardFormType) => cy.get(`[data-testid="${form}-reward-submit-button"]`)

export const checkGaugeRewardSubmit = ({
  form,
  buttonText,
  isMocked = false,
}: {
  form: RewardFormType
  buttonText: string
  isMocked?: boolean
}) => {
  cy.get(
    `[data-testid="${form}-reward-submit-button"]`,
    TIMEOUTS[getTimeoutCategory('tenderly', 'allowance', isMocked)],
  )
    .should('be.enabled')
    .and('have.text', buttonText)
  checkNoValidationErrors()
}

export const checkGaugeRewardBlocked = (form: RewardFormType) =>
  rewardButton(form).should('be.disabled').closest('form').submit()

export const submitGaugeRewardForm = ({
  form,
  isMocked = false,
  ...toastOptions
}: { form: RewardFormType; isMocked?: boolean } & ToastOptions) =>
  submitAndExpectToast(
    () => rewardButton(form).click(TIMEOUTS['ui.interaction']),
    toastOptions,
    getTimeoutCategory('tenderly', 'submit', isMocked),
  )
