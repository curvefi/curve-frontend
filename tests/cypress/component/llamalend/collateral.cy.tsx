import {
  checkCollateralDetailsLoaded,
  getCollateralInput,
  submitCollateralAddForm,
  submitCollateralRemoveForm,
} from '@cy/support/helpers/llamalend/forms/collateral.helpers'
import { LOAN_KIND_NAMES, pickKinds } from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'

describe('Collateral forms (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  ;[
    { approved: true, title: 'adds collateral (already approved)', buttonText: 'Add collateral' },
    { approved: false, title: 'approves and adds collateral', buttonText: 'Approve & Add collateral' },
  ].forEach(({ approved, title, buttonText }) => {
    pickKinds(LOAN_KIND_NAMES).forEach(kind => {
      it(`${kind}: ${title}`, () => {
        const scenario = setupMockedScenario('add-collateral', { kind, approved })
        const { collateral, currentCollateral, futureCollateral, assert } = scenario
        cy.mount(<LlamalendFormTest scenario={scenario} form="add-collateral" />)

        getCollateralInput('add-collateral-input').type(collateral)
        cy.get('[data-testid="add-collateral-submit-button"]').should('be.enabled').and('have.text', buttonText)
        checkCollateralDetailsLoaded(scenario, { current: currentCollateral, future: futureCollateral })

        cy.then(assert.beforeSubmit)
        submitCollateralAddForm(scenario).then(assert.afterSubmit)
      })
    })
  })

  pickKinds(LOAN_KIND_NAMES).forEach(kind => {
    it(`${kind}: removes collateral`, () => {
      const scenario = setupMockedScenario('remove-collateral', { kind })
      const { collateral, currentCollateral, futureCollateral, assert } = scenario
      cy.mount(<LlamalendFormTest scenario={scenario} form="remove-collateral" />)

      getCollateralInput('remove-collateral-input').type(collateral)
      cy.get('[data-testid="remove-collateral-submit-button"]')
        .should('be.enabled')
        .and('have.text', 'Remove collateral')
      checkCollateralDetailsLoaded(scenario, { current: currentCollateral, future: futureCollateral })

      cy.then(assert.beforeSubmit)
      submitCollateralRemoveForm(scenario).then(assert.afterSubmit)
    })
  })
})
