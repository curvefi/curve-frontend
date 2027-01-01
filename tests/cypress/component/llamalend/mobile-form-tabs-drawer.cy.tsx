import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { closeDrawer } from '@cy/support/helpers/data-table.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { oneMobileViewport } from '@cy/support/ui'
import type { EmptyParams } from '@evm-ui/queries/query-types'
import { FormPlacementProvider } from '@ui/features/form-context/FormPlacementProvider'
import { FormTab, FormTabs } from '@ui/features/forms/tabs/FormTabs'

const menu = [
  { value: 'loan-increase', label: 'Borrow', component: () => <div data-testid="borrow-panel">Borrow form</div> },
  { value: 'loan-decrease', label: 'Repay', component: () => <div data-testid="repay-panel">Repay form</div> },
  {
    value: 'collateral',
    label: 'Collateral',
    subTabs: [
      {
        value: 'add',
        label: 'Add',
        component: () => <div data-testid="add-collateral-panel">Add collateral form</div>,
      },
      {
        value: 'remove',
        label: 'Remove',
        component: () => <div data-testid="remove-collateral-panel">Remove collateral form</div>,
      },
    ],
  },
] satisfies FormTab<EmptyParams>[]

// Inactive tab panels may be unmounted, so cy.get(...).should('not.be.visible') can time out before selection.
const shouldBeInvisibleOrNotExist = (testId: string) => {
  cy.get('body').then($body => {
    const selector = `[data-testid="${testId}"]`
    if ($body.find(selector).length) cy.get(selector).should('not.be.visible')
  })
}

const openMobileAction = (action: string, label: string, panelTestId: string, assertDrawer?: () => void) => {
  shouldBeInvisibleOrNotExist(panelTestId)
  cy.get(`[data-testid="mobile-form-action-${action}"]`, TIMEOUTS['ui.interaction']).click()
  cy.get('[data-testid="mobile-form-drawer"]', TIMEOUTS['ui.render']).should('be.visible')
  cy.get('[data-testid="mobile-form-active-action"]').should('be.visible').and('have.text', label)
  cy.get(`[data-testid="tab-${action}"]`).should('not.exist')
  cy.get(`[data-testid="${panelTestId}"]`).should('be.visible')
  assertDrawer?.()
  closeDrawer('mobile')
  cy.get(`[data-testid="${panelTestId}"]`).should('not.be.visible')
}
const [WIDTH, HEIGHT] = oneMobileViewport()

describe('Mobile FormTabs drawer', () => {
  beforeEach(() => cy.viewport(WIDTH, HEIGHT))
  it('opens the drawer on the selected market action', () => {
    cy.mount(
      <ComponentTestWrapper>
        <FormPlacementProvider placement="mobile-drawer">
          <FormTabs params={{}} menu={menu} />
        </FormPlacementProvider>
      </ComponentTestWrapper>,
    )

    openMobileAction('loan-increase', 'Borrow', 'borrow-panel')
    openMobileAction('loan-decrease', 'Repay', 'repay-panel')
    openMobileAction('collateral', 'Collateral', 'add-collateral-panel', () => {
      cy.get('[data-testid="tab-add"]').should('be.visible')
      cy.get('[data-testid="tab-remove"]').should('be.visible')
    })
  })
})
