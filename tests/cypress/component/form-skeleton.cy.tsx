import { DepositForm } from '@/llamalend/features/supply/components/DepositForm'
import { LlamalendTestProviders } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import { llamaNetworks, resetLlamaTestContext } from '@cy/support/helpers/llamalend/test-context.helpers'
import Stack from '@mui/material/Stack'
import { FormSkeleton } from '@ui/features/forms/tabs/FormSkeleton'
import { type FormTab, FormTabs } from '@ui/features/forms/tabs/FormTabs'
import { t } from '@ui/lib/i18n'

type DepositTabsParams = Record<string, never>

const depositMenu = [
  {
    value: 'deposit',
    label: t`Deposit`,
    component: (props: DepositTabsParams) => <DepositForm networks={llamaNetworks} {...props} />,
  },
] satisfies FormTab<DepositTabsParams>[]

const HEIGHT_TOLERANCE = 1

const getHeight = (selector: string) =>
  cy
    .get(selector)
    .should('be.visible')
    .then($element => $element[0].getBoundingClientRect().height)

const shouldMatchHeight = (actualSelector: string, skeletonSelector: string) => {
  getHeight(skeletonSelector).then(skeletonHeight =>
    getHeight(actualSelector).should(actualHeight =>
      expect(actualHeight).to.be.closeTo(skeletonHeight, HEIGHT_TOLERANCE),
    ),
  )
}

describe('FormSkeleton', () => {
  beforeEach(resetLlamaTestContext)

  it('matches the layout heights of a one-input deposit form', () => {
    cy.mount(
      <LlamalendTestProviders scenario={setupMockedScenario('deposit', { chainId: 1, approved: true })}>
        <Stack>
          <Stack data-testid="skeleton-form">
            <FormSkeleton />
          </Stack>
          <Stack data-testid="actual-form">
            <FormTabs params={{}} menu={depositMenu} />
          </Stack>
        </Stack>
      </LlamalendTestProviders>,
    )

    cy.get('[data-testid="actual-form"] [data-testid="supply-deposit-input"]').should('be.visible')

    shouldMatchHeight(
      '[data-testid="actual-form"] [data-testid="tab-deposit"]',
      '[data-testid="skeleton-form"] [data-testid="tab-tab"]',
    )
    shouldMatchHeight(
      '[data-testid="actual-form"] [data-testid="supply-deposit-input"]',
      '[data-testid="skeleton-form"] .MuiCard-root .MuiSkeleton-rectangular',
    )
    shouldMatchHeight(
      '[data-testid="actual-form"] [data-testid="supply-deposit-submit-button"]',
      '[data-testid="skeleton-form"] .MuiCardContent-root > button.MuiButton-root',
    )
    shouldMatchHeight('[data-testid="actual-form"] .MuiCard-root', '[data-testid="skeleton-form"] .MuiCard-root')
  })
})
