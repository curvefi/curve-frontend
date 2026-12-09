import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import {
  checkDepositSubmit,
  submitDepositForm,
  writeDepositForm,
} from '@cy/support/helpers/llamalend/forms/supply/deposit.helpers'
import {
  checkSupplyActionInfoValues,
  checkSupplyFormReset,
  checkSupplyInputValidation,
} from '@cy/support/helpers/llamalend/forms/supply/supply.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import type { createDepositScenario } from '@cy/support/helpers/llamalend/scenario/mocked/supply-deposit.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases: (Omit<Parameters<typeof createDepositScenario>[0], 'chainId'> & {
  title: string
  validate?: boolean
  confirmLowSolvency?: boolean
})[] = [
  { title: 'validates amounts, fills and submits (already approved)', validate: true },
  { title: 'fills, approves, and submits', approved: false },
  { title: 'caps Max by the wallet balance', maxLimitedBy: 'wallet', useMax: true },
  { title: 'caps Max by the vault limit', maxLimitedBy: 'vault', useMax: true, validate: true },
  {
    title: 'confirms a deposit at the low solvency boundary',
    solvencyPercent: SOLVENCY_THRESHOLDS.low,
    confirmLowSolvency: true,
  },
  { title: 'submits without confirmation at the solvent boundary', solvencyPercent: SOLVENCY_THRESHOLDS.solvent },
  { title: 'blocks deposits below the low solvency boundary', solvencyPercent: SOLVENCY_THRESHOLDS.low - 1 },
  { title: 'blocks deposits for a disabled market', controller: '0xaD444663c6C92B497225c6cE65feE2E7F78BFb86' }, // sDOLA - crvUSD
]

describe('DepositForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(
    ({ title, useMax, validate, approved = true, solvencyPercent, confirmLowSolvency, controller, ...options }) => {
      it(title, () => {
        const scenario = setupMockedScenario('deposit', {
          chainId,
          approved,
          useMax,
          solvencyPercent,
          controller,
          ...options,
        })
        const { input, expected, assert } = scenario
        cy.mount(<LlamalendFormTest scenario={scenario} form="deposit" />)

        if (validate) {
          checkSupplyInputValidation({ type: 'deposit', max: expected.max })
          cy.then(assert.blocked)
        }
        if (useMax) {
          cy.get('[data-testid="supply-deposit-input"] [data-testid="input-chip-100%"]').click()
          cy.get('[data-testid="supply-deposit-input"] input').should('have.attr', 'data-value', input.amount)
        } else {
          writeDepositForm({ amount: input.amount })
        }
        const blocked = !!controller || expected.solvencyPercent < SOLVENCY_THRESHOLDS.low
        checkDepositSubmit(scenario, {
          buttonText: approved ? 'Deposit' : 'Approve & Deposit',
          withDisabledAlert: !!controller,
          solvencyPercent: expected.solvencyPercent,
        })
        if (blocked) {
          cy.then(assert.blocked)
          return
        }
        checkSupplyActionInfoValues(scenario, expected.actionInfo)
        cy.then(assert.beforeSubmit)
        submitDepositForm(scenario, { confirmLowSolvency, assertBlocked: assert.blocked }).then(assert.afterSubmit)
        checkSupplyFormReset({ type: 'deposit' })
      })
    },
  )
})
