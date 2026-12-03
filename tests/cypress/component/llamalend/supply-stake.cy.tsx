import { StakeForm } from '@/llamalend/features/supply/components/StakeForm'
import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import { getTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { MockLoanTestWrapper } from '@cy/support/helpers/llamalend/MockLoanTestWrapper'
import { createStakeScenario } from '@cy/support/helpers/llamalend/mocks/supply-stake.mocks'
import { checkStakeSubmit, submitStakeForm, writeStakeForm } from '@cy/support/helpers/llamalend/supply/stake.helpers'
import {
  checkSupplyActionInfoValues,
  checkSupplyFormReset,
  checkSupplyInputValidation,
  getSupplyInputBalanceValueAttr,
  selectMaxSupplyInput,
} from '@cy/support/helpers/llamalend/supply/supply.helpers'
import {
  llamaNetworks,
  setupMockedLlamalendComponentTest,
  setGasInfo,
  setLlamaApi,
} from '@cy/support/helpers/llamalend/test-context.helpers'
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
  { title: 'blocks staking for a disabled market', controller: getTestMarket('one-way-market-30').controller },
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
        const { input, market, llamaApi, expected, assertPreSubmit, assertSubmit, assertBlocked } = createStakeScenario(
          { chainId, approved, isFull, hasGauge, solvencyPercent, ...options },
        )
        setLlamaApi(llamaApi)
        setGasInfo({ chainId })
        cy.mount(
          <MockLoanTestWrapper llamaApi={llamaApi} market={market}>
            <StakeForm networks={llamaNetworks} />
          </MockLoanTestWrapper>,
        )

        getSupplyInputBalanceValueAttr({ type: 'stake', isMocked: true }).should('equal', expected.max)
        if (validate) {
          checkSupplyInputValidation({ type: 'stake', max: expected.max })
          cy.then(assertBlocked)
        }
        if (isFull) selectMaxSupplyInput({ type: 'stake', isMocked: true })
        else writeStakeForm({ assets: input.amount })
        if (options.controller || expected.solvencyPercent < SOLVENCY_THRESHOLDS.low) {
          cy.get('[data-testid="alert-disable-form"]').should('be.visible')
          cy.get('[data-testid="supply-stake-submit-button"]').should('not.exist')
          cy.then(assertBlocked)
          return
        }
        checkStakeSubmit({
          buttonText: approved ? 'Stake' : 'Approve & Stake',
          hasGauge,
          gaugeKilled: options.gaugeKilled,
          isMocked: true,
        })
        if (hasGauge === false) {
          cy.then(assertBlocked)
          return
        }
        checkSupplyActionInfoValues({ ...expected.actionInfo, isMocked: true })
        cy.then(assertPreSubmit)
        submitStakeForm({ confirmLowSolvency, assertBlocked, isMocked: true }).then(assertSubmit)
        checkSupplyFormReset({ type: 'stake' })
      })
    },
  )
})
