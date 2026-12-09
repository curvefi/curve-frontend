import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import {
  checkStakeSubmit,
  submitStakeForm,
  writeStakeForm,
} from '@cy/support/helpers/llamalend/forms/supply/stake.helpers'
import {
  checkSupplyActionInfoValues,
  checkSupplyFormReset,
  checkSupplyInputValidation,
  getSupplyInputBalanceValueAttr,
  selectMaxSupplyInput,
} from '@cy/support/helpers/llamalend/forms/supply/supply.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import type { createStakeScenario } from '@cy/support/helpers/llamalend/scenario/mocked/supply-stake.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases: (Omit<Parameters<typeof createStakeScenario>[0], 'chainId'> & {
  title: string
  validate?: boolean
  confirmLowSolvency?: boolean
})[] = [
  { title: 'validates amounts, fills and submits (already approved)', validate: true },
  { title: 'fills, approves, and submits', approved: false },
  { title: 'stakes the exact share balance with Max', isFull: true, approved: false },
  { title: 'blocks staking without a gauge', hasGauge: false },
  { title: 'warns and still submits with a killed gauge', gaugeKilled: true },
  {
    title: 'confirms staking at the low solvency boundary',
    solvencyPercent: SOLVENCY_THRESHOLDS.low,
    confirmLowSolvency: true,
  },
  { title: 'blocks staking below the low solvency boundary', solvencyPercent: SOLVENCY_THRESHOLDS.low - 1 },
  { title: 'blocks staking for a disabled market', controller: '0xaD444663c6C92B497225c6cE65feE2E7F78BFb86' }, // sDOLA - crvUSD
]

describe('StakeForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(
    ({
      title,
      validate,
      approved = true,
      isFull = false,
      hasGauge,
      solvencyPercent,
      confirmLowSolvency,
      ...options
    }) => {
      it(title, () => {
        const scenario = setupMockedScenario('stake', {
          chainId,
          approved,
          isFull,
          hasGauge,
          solvencyPercent,
          ...options,
        })
        const { input, expected, assert } = scenario
        cy.mount(<LlamalendFormTest scenario={scenario} form="stake" />)

        getSupplyInputBalanceValueAttr(scenario, { type: 'stake' }).should('equal', expected.max)
        if (validate) {
          checkSupplyInputValidation({ type: 'stake', max: expected.max })
          cy.then(assert.blocked)
        }
        if (isFull) selectMaxSupplyInput(scenario, { type: 'stake' })
        else writeStakeForm({ assets: input.amount })
        if (options.controller || expected.solvencyPercent < SOLVENCY_THRESHOLDS.low) {
          cy.get('[data-testid="alert-disable-form"]').should('be.visible')
          cy.get('[data-testid="supply-stake-submit-button"]').should('not.exist')
          cy.then(assert.blocked)
          return
        }
        checkStakeSubmit(scenario, {
          buttonText: approved ? 'Stake' : 'Approve & Stake',
          hasGauge,
          gaugeKilled: options.gaugeKilled,
        })
        if (hasGauge === false) {
          cy.then(assert.blocked)
          return
        }
        checkSupplyActionInfoValues(scenario, expected.actionInfo)
        cy.then(assert.beforeSubmit)
        submitStakeForm(scenario, { confirmLowSolvency, assertBlocked: assert.blocked }).then(assert.afterSubmit)
        checkSupplyFormReset({ type: 'stake' })
      })
    },
  )
})
