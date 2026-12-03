import type { HttpRequestInterceptor } from 'cypress/types/net-stubbing'
import { oneInt, oneOf } from '@cy/support/generators'

export const e2eBaseUrl = () => Cypress.config('baseUrl')

const [MIN_WIDTH, TABLET_BREAKPOINT, DESKTOP_BREAKPOINT, MAX_WIDTH] = [320, 820, 1200, 2000]
const [MIN_HEIGHT, MAX_HEIGHT] = [600, 1000]

export { TABLET_BREAKPOINT }

export const oneDesktopViewport = () =>
  [oneInt(DESKTOP_BREAKPOINT, MAX_WIDTH), oneInt(MIN_HEIGHT, MAX_HEIGHT), 'desktop'] as const

export const oneMobileViewport = () =>
  [oneInt(MIN_WIDTH, TABLET_BREAKPOINT), oneInt(MIN_HEIGHT, MAX_HEIGHT), 'mobile'] as const

const oneTabletViewport = () =>
  [oneInt(TABLET_BREAKPOINT, DESKTOP_BREAKPOINT), oneInt(MIN_HEIGHT, MAX_HEIGHT), 'tablet'] as const

export const oneMobileOrTabletViewport = () => oneOf<Viewport>(oneMobileViewport(), oneTabletViewport())

export const oneTabletOrDesktopViewport = () => oneOf<Viewport>(oneTabletViewport(), oneDesktopViewport())

export type Breakpoint = 'mobile' | 'tablet' | 'desktop'
type Viewport = readonly [number, number, Breakpoint]

export const allViewports = () => [oneMobileViewport(), oneTabletViewport(), oneDesktopViewport()] satisfies Viewport[]

export const oneViewport = () => oneOf(...allViewports())

/** Opens the tooltip of an element: by hover on tablet and desktop, by touch on mobile where it shows in a drawer */
export const openTooltip = (selector: string, breakpoint: Breakpoint) =>
  breakpoint === 'mobile'
    ? // MUI's drawer reads the first touch of every touchstart, which cypress leaves empty
      cy.get(selector).trigger('touchstart', { touches: [{}] })
    : cy.get(selector).trigger('mouseover')

/** Browsers and ECharts lay out with fractional pixels that round differently in CI, so allow one CSS pixel. */
export const SUBPIXEL_TOLERANCE = 1

const isInViewport = ($el: JQuery) => {
  const height = Cypress.$(cy.state('window')).height()!
  const width = Cypress.$(cy.state('window')).width()!
  const rect = $el[0].getBoundingClientRect()
  const [x, y] = [rect.left + rect.width / 2, rect.top + rect.height / 2]
  return y > 0 && y < height && x > 0 && x < width
}

export const assertInViewport = ($el: JQuery) =>
  // eslint-disable-next-line @typescript-eslint/no-base-to-string, @typescript-eslint/restrict-template-expressions -- Existing violation before enabling this rule.
  expect(isInViewport($el), `${$el} should be in the viewport`).to.be.true
export const assertNotInViewport = ($el: JQuery) =>
  // eslint-disable-next-line @typescript-eslint/no-base-to-string, @typescript-eslint/restrict-template-expressions -- Existing violation before enabling this rule.
  expect(isInViewport($el), `${$el} should not be in the viewport`).to.be.false

const oneDexPath = () => oneOf('', 'dex')
export const oneAppPath = () => oneOf(...([oneDexPath(), 'lend', 'dao', 'crvusd', 'llamalend'] as const))

export type AppPath = ReturnType<typeof oneAppPath>

/** Intercept callback for blocking the backend for testing. We use 510 to avoid the HTTP retries for some 5xx errors */
export const UnexpectedApiRequest: HttpRequestInterceptor = req =>
  req.reply({ statusCode: 510, body: { error: `Unexpected API request in Cypress test to url ${req.url}` } })

// scrollbar in px for the test browser.
export const SCROLL_WIDTH =
  Cypress.browser.name === 'firefox'
    ? Cypress.browser.isHeadless && +Cypress.browser.majorVersion < 161
      ? 12 // Firefox 161+ uses overlay scrollbars in headless mode too.
      : 0
    : 15

/**
 * This hook skips all tests after a failed one. Useful for tests that are interdependent or when running interactively.
 * We don't use `Cypress.stop()` because it stops the entire test run, not just the current test.
 **/
export function skipTestsAfterFailure() {
  let failed = false
  beforeEach(function () {
    if (failed) this.skip() // skip when any test failed since they are interdependent
  })

  afterEach(function () {
    failed ||= this.currentTest!.state === 'failed'
  })
}

/** Maps items sequentially because Cypress chains cannot be combined with Promise.all. */
export const cyMap = <T, R>(items: readonly T[], callback: (item: T) => Cypress.Chainable<R>) =>
  items.reduce(
    (chain, item) => chain.then(results => callback(item).then(result => [...results, result])),
    cy.wrap<R[]>([]),
  )

export const closeTo = (expected: number, tolerance: number) => (value: string | undefined) =>
  expect(Number(value?.replaceAll(',', ''))).to.be.closeTo(expected, tolerance)

export const checkNoValidationErrors = () =>
  cy.get('[data-testid="helper-message-error"], [data-testid="loan-form-errors"]').should('not.exist')
