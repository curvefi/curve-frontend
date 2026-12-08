import type { ReactNode } from 'react'
import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { Accordion } from '@ui/components/Accordion'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import { constQ, q, type QueryProp } from '@ui/features/queries/util'
import { PLACEHOLDERS } from '@ui/lib/skeleton'

const render = (query: QueryProp<ReactNode>) => (
  <ComponentTestWrapper>
    <TypographySkeleton query={query} placeholder="amount" data-testid="value" />
  </ComponentTestWrapper>
)

describe('TypographySkeleton', () => {
  it('keeps errors passive inside an accordion while retaining normal copy behavior elsewhere', () => {
    const query = q({ data: undefined, isLoading: false, error: new Error('Unavailable') })
    cy.viewport(1280, 800)
    cy.mount(
      <ComponentTestWrapper>
        <Accordion
          title="Route provider"
          testId="error-accordion"
          info={<TypographySkeleton query={query} placeholder="amount" disableErrorButton />}
        >
          Route details
        </Accordion>
      </ComponentTestWrapper>,
    ).then(({ rerender }) => {
      cy.window().then(({ navigator }) => cy.stub(navigator.clipboard, 'writeText').as('writeText').resolves())
      cy.get('[data-testid="error-accordion"] > button').as('header').should('have.attr', 'aria-expanded', 'false')
      cy.get('@header').find('button, [role="button"], [tabindex]').should('not.exist')
      cy.get('[data-error]').trigger('mouseover')
      cy.get('[role="tooltip"]').should('contain.text', 'Unavailable').and('not.contain.text', 'Click to copy')
      cy.get('[data-error]').click()
      cy.get('@header').should('have.attr', 'aria-expanded', 'true')
      cy.get('@writeText').should('not.have.been.called')

      cy.then(() => rerender(render(query)))
      cy.get('[data-error]').should('have.prop', 'tagName', 'BUTTON').click()
      cy.get('@writeText').should('have.been.calledOnce')
    })
  })

  it('masks loading content and renders fallback text when the query settles without data', () => {
    cy.mount(render(q({ data: undefined, isLoading: true, error: null }))).then(({ rerender }) => {
      cy.get('[data-testid="value"]').should('have.text', `${PLACEHOLDERS.amount}`).and('not.be.visible')
      cy.get('.MuiSkeleton-root').should('be.visible')
      cy.get('[role="progressbar"]').should('not.exist')

      cy.then(() => rerender(render(constQ(undefined))))
      cy.get('[data-testid="value"]').should('have.text', '-').and('be.visible')
      cy.get('.MuiSkeleton-root').should('not.exist')
      cy.get('[role="progressbar"]').should('not.exist')

      cy.then(() => rerender(render(q({ data: null, isLoading: false, error: new Error('Unavailable') }))))
      cy.get('[data-testid="value"]').should('exist')
      cy.get('.MuiSkeleton-root').should('not.exist')
      cy.get('[role="progressbar"]').should('not.exist')
    })
  })

  ;[null, new Error('Refresh failed')].forEach(error => {
    it(`keeps zero visible with a spinner while refreshing ${error ? 'with' : 'without'} an error`, () => {
      cy.mount(render(q({ data: 0, isLoading: true, error }))).then(({ rerender }) => {
        cy.get('[data-testid="value"]').should('have.text', '0').and('be.visible')
        cy.get('.MuiSkeleton-root').should('not.exist')
        cy.get('[role="progressbar"]').should('be.visible')

        cy.then(() => rerender(render(q({ data: 0, isLoading: false, error }))))
        cy.get('[data-testid="value"]').should('have.text', '0').and('be.visible')
        cy.get('[role="progressbar"]').should('not.exist')
      })
    })
  })

  it('shows a spinner alongside an error while retrying without data', () => {
    const error = new Error('Unavailable')
    cy.mount(render(q({ data: undefined, isLoading: true, error }))).then(({ rerender }) => {
      cy.get('[data-testid="value"]').should('have.text', '')
      cy.get('[data-error]').should('be.visible')
      cy.get('.MuiSkeleton-root').should('not.exist')
      cy.get('[role="progressbar"]').should('be.visible')

      cy.then(() => rerender(render(q({ data: undefined, isLoading: false, error }))))
      cy.get('[data-error]').should('be.visible')
      cy.get('[role="progressbar"]').should('not.exist')
    })
  })
})
