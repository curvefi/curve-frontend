import '@/global-extensions'
import { mount } from 'cypress/react'
import { skipTestsAfterFailure } from '@cy/support/ui'
import { persister, queryClient } from '@ui/features/queries/query-client'
import { serializeConsole } from './console'

serializeConsole(console)

beforeEach(() => {
  queryClient.clear()
  cy.then(() => persister.removeClient())
})

/** Global Cypress exception handler to ignore specific known errors. */
Cypress.on(
  'uncaught:exception',
  (
    error, // Reverted transaction errors are passed as a prop, React DevTools tries to serialize that and fails.
  ) => !error?.message?.includes('Do not know how to serialize a BigInt'),
)

Cypress.Commands.add('mount', (component, options) => mount(component, options))

if (Cypress.config('isInteractive')) {
  skipTestsAfterFailure()
}
