import { CyHttpMessages } from 'cypress/types/net-stubbing'
import { oneBool } from '@cy/support/generators'
import { createLendingVaultChainsResponse } from '@cy/support/helpers/lending-mocks'
import { setupLlamalendListMocks } from '@cy/support/helpers/llamalend/market-list-mocks'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { e2eBaseUrl } from '@cy/support/ui'
import type { ErrorContext, ErrorReportFormValues } from '@ui/features/report-error/useErrorReportForm'
import { SENTRY_DSN } from '@ui/features/sentry'

const INVALID_ICON_ADDRESS = '0x0000000000000000000000000000000000000001' as const
const DOM_MUTATION_ERROR =
  "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node."

const visitErrorBoundary = (errorFactory: (win: Cypress.AUTWindow) => Error) => {
  const { ethereum, ...otherChains } = createLendingVaultChainsResponse()
  setupLlamalendListMocks({
    ethereum: {
      ...ethereum,
      data: ethereum.data.map(market => ({
        ...market,
        // Keep the API response valid, then trigger the render error from the icon path below.
        collateral_token: { ...market.collateral_token, address: INVALID_ICON_ADDRESS },
      })),
    },
    ...otherChains,
  }).lendingVaults.as('error')
  const url = '/llamalend/ethereum/markets'
  cy.visit(url, {
    ...TIMEOUTS['ui.pageLoad'],
    onBeforeLoad: win => {
      const { String } = win
      // eslint-disable-next-line @typescript-eslint/unbound-method -- Existing violation before enabling this rule.
      const originalToLowerCase = String.prototype.toLowerCase
      String.prototype.toLowerCase = function (this: string) {
        // only throw from the token icon, so the error happens while rendering and not in the data conversion
        if (this.toString() === INVALID_ICON_ADDRESS && new win.Error().stack?.includes('TokenIcon')) {
          throw errorFactory(win)
        }
        return originalToLowerCase.call(this)
      }
    },
  })
  cy.wait('@error', TIMEOUTS['mock.prices.markets'])
  return e2eBaseUrl() + url
}

const visitNotFoundPage = () => {
  const url = '/llamalend/ethereum/markets/non-existent-market'
  cy.visit(url, { timeout: TIMEOUTS['ui.pageLoad'].timeout })
  return e2eBaseUrl() + url
}

type SentryException = { type: string; value: string; stacktrace?: { frames?: object[] } }

type SentryPayload = {
  message?: string
  fingerprint?: string[]
  exception?: { values?: SentryException[] }
  extra: { body: ErrorReportBody }
}

type ErrorReportBody = { formData: ErrorReportFormValues; url: string; context: { title: string; subtitle: string } }

function check500Error({ context }: ErrorReportBody, exception: SentryException | undefined) {
  const [expectedName, expectedMessage] = ['TypeError', 'toLowerCase is not a function']
  expect(exception).to.deep.include({ type: expectedName, value: expectedMessage })
  expect(exception?.stacktrace?.frames ?? []).not.to.have.length(0)
  expect(Object.keys(context)).to.have.members(['title', 'subtitle', 'error'])
  const { subtitle, error, title } = context as Record<keyof ErrorContext, string>
  expect(title).to.equal('Unexpected Error')
  expect(subtitle).to.contain(expectedMessage)
  const errorData = JSON.parse(error) as { message: string; name: string; stack: string }
  const { message: actualMessage, name: actualName, stack } = errorData
  expect(actualName).to.equal(expectedName)
  expect(actualMessage).to.contain(expectedMessage)
  if (Cypress.isBrowser('firefox')) {
    // Firefox stack frames only contain source or chunk names. The error is thrown by the token icon.
    expect(stack).to.match(/TokenIcon(?:\.tsx|-.*\.js)/)
  } else {
    expect(stack).to.contain(expectedName)
    expect(stack).to.contain(expectedMessage)
  }
}

describe('Error Boundary', () => {
  // note: this must be the first in the file, as firefox might cache responses from other tests
  it('should show error page when it hits the error boundary', () => {
    visitErrorBoundary(({ TypeError }) => new TypeError('toLowerCase is not a function'))
    cy.get('[data-testid="error-title"]', TIMEOUTS['ui.render']).should('contain.text', 'Unexpected Error')
    cy.get('[data-testid="error-subtitle"]').should('contain.text', 'toLowerCase is not a function')
    cy.get('[data-testid="retry-error-button"]').click()
    cy.wait('@error', TIMEOUTS['mock.prices.markets']) // API called again
  })

  const is500 = oneBool() // test either 404 or 500 error page
  it(`should submit ${is500 ? 500 : 404} error reports`, () => {
    const url = is500
      ? visitErrorBoundary(({ TypeError }) => new TypeError('toLowerCase is not a function'))
      : visitNotFoundPage()
    const address = '0xabc123'
    const description = 'Got an error'
    const contact = 'test@curve.fi'
    // Sentry sends envelope format: newline-delimited JSON with body in extra.body
    const { origin, pathname } = new URL(SENTRY_DSN)
    cy.intercept(
      'POST',
      `${origin}/api/${pathname}/envelope/?**`,
      // eslint-disable-next-line @typescript-eslint/unbound-method
      ({ body: envelope, reply }: CyHttpMessages.IncomingHttpRequest<string, unknown>) => {
        const lines = envelope.split('\n').filter(Boolean)
        const event = JSON.parse(lines[2]) as SentryPayload // event payload is the third line

        const body = event.extra?.body
        expect(body, `Sentry envelope: ${envelope}`).to.be.an('object')
        expect(Object.keys(body)).to.have.members(['formData', 'url', 'context'])
        expect(body.formData).to.deep.equal({ address, contactMethod: 'email', contact, description })
        expect(body.url).to.equal(url)
        if (is500) {
          check500Error(body, event.exception?.values?.[0])
        } else {
          expect(event.message).to.equal('Error Report')
          expect(body).to.deep.equal({
            formData: { address, contactMethod: 'email', contact, description },
            url,
            context: { title: '404', subtitle: 'Page Not Found' },
          })
        }

        reply({
          statusCode: 200,
          body: {},
          headers: { 'access-control-allow-origin': '*', 'access-control-allow-credentials': 'true' },
        })
      },
    ).as('sentryReport')

    cy.get('[data-testid="submit-error-report-button"]', TIMEOUTS['ui.interaction']).click()
    cy.get('[data-testid="submit-error-report-modal"]').should('be.visible')
    cy.get('[data-testid="submit-error-report-address"]')
      .invoke('val')
      .should('match', /^0x[a-fA-F0-9]{40}$/)
    cy.get('[data-testid="submit-error-report-address"]').clear()
    cy.get('[data-testid="submit-error-report-address"]').type(address)
    cy.get('[data-testid="submit-error-report-contact"]').type(contact)
    cy.get('[data-testid="submit-error-report-description"]').type(description)
    cy.get('[data-testid="submit-error-report-submit"]').click()

    cy.wait('@sentryReport', TIMEOUTS['mock.sentry.report'])
    cy.get('[data-testid="submit-error-report-modal"]').should('not.exist')
  })

  it('should show some guidance when a DOM mutation error occurs', () => {
    visitErrorBoundary(({ DOMException }) => new DOMException(DOM_MUTATION_ERROR, 'NotFoundError'))
    cy.get('[data-testid="error-title"]', TIMEOUTS['ui.render']).should('contain.text', 'Unexpected Error')
    cy.get('[data-testid="error-subtitle"]').should('contain.text', 'Please refresh the page and try again.')
  })

  it('should open error report with wallet address when the route-aware layout crashes after WagmiProvider', () => {
    cy.visit('/dex/bad-chain', {
      onLoad: win => {
        const warn = win.console.warn
        win.console.warn = (...args: string[]) => {
          // throw when `useOnChainUnavailable` tries to redirect the user due to the bad chain name in the URL
          if (args[0].includes('Redirecting from')) throw new Error('Simulating error')
          return warn(...args)
        }
      },
    })

    cy.get('[data-testid="error-title"]', TIMEOUTS['ui.render']).should('contain.text', 'Root route error')
    cy.get('[data-testid="submit-error-report-button"]').click()
    cy.get('[data-testid="submit-error-report-modal"]').should('be.visible')
    cy.get('[data-testid="submit-error-report-address"]')
      .invoke('val')
      .should('match', /^0x[a-fA-F0-9]{40}$/)
  })

  it('should open error report without wallet address when app crashes before WagmiProvider', () => {
    cy.visit('/dex/ethereum/pools', {
      onBeforeLoad: win => {
        // Invalid persisted JSON throws in the storage hook before WagmiProvider renders.
        win.localStorage.setItem('impersonated-address', 'invalid-json')
      },
    })

    cy.get('[data-testid="error-title"]', TIMEOUTS['ui.render']).should('contain.text', 'Root layout error')
    cy.get('[data-testid="submit-error-report-button"]').click()
    cy.get('[data-testid="submit-error-report-modal"]').should('be.visible')
    cy.get('[data-testid="submit-error-report-address"]').should('have.value', '')
  })
})
