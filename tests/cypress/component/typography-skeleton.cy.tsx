import type { ReactNode } from 'react'
import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { PLACEHOLDERS } from '@ui/components/Skeleton'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import { constQ, q, type QueryProp } from '@ui/features/queries/util'

const render = (query: QueryProp<ReactNode>) => (
  <ComponentTestWrapper>
    <TypographySkeleton query={query} placeholder={PLACEHOLDERS.amount} data-testid="value" />
  </ComponentTestWrapper>
)

describe('TypographySkeleton', () => {
  it('masks loading content and removes it when the query settles without data', () => {
    cy.mount(render(q({ data: undefined, isLoading: true, error: null }))).then(({ rerender }) => {
      cy.get('[data-testid="value"]').should('have.text', `${PLACEHOLDERS.amount}`).and('not.be.visible')
      cy.get('.MuiSkeleton-root').should('be.visible')

      cy.then(() => rerender(render(constQ(undefined))))
      cy.get('[data-testid="value"]').should('have.text', '-').and('be.visible')
      cy.get('.MuiSkeleton-root').should('not.exist')

      cy.then(() => rerender(render(q({ data: null, isLoading: false, error: new Error('Unavailable') }))))
      cy.get('[data-testid="value"]').should('have.text', '')
      cy.get('.MuiSkeleton-root').should('not.exist')
    })
  })

  it('formats zero and keeps cached data visible while loading or showing an error', () => {
    cy.mount(
      <ComponentTestWrapper>
        <TypographySkeleton
          query={q({ data: 0, isLoading: true, error: new Error('Refresh failed') })}
          placeholder={PLACEHOLDERS.amount}
          format={value => value.toFixed(2)}
          data-testid="value"
        />
      </ComponentTestWrapper>,
    )
    cy.get('[data-testid="value"]').should('have.text', '0.00').and('be.visible')
    cy.get('.MuiSkeleton-root').should('not.exist')
  })
})
