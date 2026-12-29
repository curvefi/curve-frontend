import {
  checkCollateralDetailsLoaded,
  getCollateralInput,
  submitCollateralAddForm,
  submitCollateralRemoveForm,
} from '@cy/support/helpers/llamalend/forms/collateral.helpers'
import { checkLoanSubmitButton } from '@cy/support/helpers/llamalend/forms/loan-form.helpers'
import { LOAN_KIND_NAMES } from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { pickLoanKinds } from '@cy/support/helpers/llamalend/markets.utils'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'

describe('Collateral forms (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  ;[
    { approved: true, title: 'adds collateral (already approved)', buttonText: 'Add collateral' },
    { approved: false, title: 'approves and adds collateral', buttonText: 'Approve & Add collateral' },
  ].forEach(({ approved, title, buttonText }) => {
    pickLoanKinds(LOAN_KIND_NAMES).forEach(kind => {
      it(`${kind}: ${title}`, () => {
        const scenario = setupMockedScenario('add-collateral', { kind, approved })
        const { collateral, currentCollateral, futureCollateral, assert } = scenario
        cy.mount(<LlamalendFormTest scenario={scenario} form="add-collateral" />)

        getCollateralInput('add-collateral-input').type(collateral)
        checkLoanSubmitButton('add-collateral', buttonText)
        checkCollateralDetailsLoaded(scenario, { current: currentCollateral, future: futureCollateral })

        cy.then(assert.beforeSubmit)
        submitCollateralAddForm(scenario).then(assert.afterSubmit)
      })
    })
  })

  pickLoanKinds(LOAN_KIND_NAMES).forEach(kind => {
    it(`${kind}: removes collateral`, () => {
      const scenario = setupMockedScenario('remove-collateral', { kind })
      const { collateral, currentCollateral, futureCollateral, assert } = scenario
      cy.mount(<LlamalendFormTest scenario={scenario} form="remove-collateral" />)

      getCollateralInput('remove-collateral-input').type(collateral)
      checkLoanSubmitButton('remove-collateral', 'Remove collateral')
      checkCollateralDetailsLoaded(scenario, { current: currentCollateral, future: futureCollateral })

      cy.then(assert.beforeSubmit)
      submitCollateralRemoveForm(scenario).then(assert.afterSubmit)
    })
  })
})
