import { DepositForm } from '@/llamalend/features/supply/components/DepositForm'
import { SOLVENCY_THRESHOLDS } from '@/llamalend/markets.constants'
import { getTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { MockLoanTestWrapper } from '@cy/support/helpers/llamalend/MockLoanTestWrapper'
import { createDepositScenario } from '@cy/support/helpers/llamalend/mocks/supply-deposit.mocks'
import {
  checkDepositSubmit,
  submitDepositForm,
  writeDepositForm,
} from '@cy/support/helpers/llamalend/supply/deposit.helpers'
import {
  checkSupplyActionInfoValues,
  checkSupplyFormReset,
  checkSupplyInputValidation,
} from '@cy/support/helpers/llamalend/supply/supply.helpers'
import {
  llamaNetworks,
  setGasInfo,
  setLlamaApi,
  setupMockedLlamalendComponentTest,
} from '@cy/support/helpers/llamalend/test-context.helpers'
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
  { title: 'blocks deposits for a disabled market', controller: getTestMarket('one-way-market-30').controller },
]

describe('DepositForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(
    ({ title, useMax, validate, approved = true, solvencyPercent, confirmLowSolvency, controller, ...options }) => {
      it(title, () => {
        const { input, market, llamaApi, expected, assertPreSubmit, assertSubmit, assertBlocked } =
          createDepositScenario({ chainId, approved, useMax, solvencyPercent, controller, ...options })
        setLlamaApi(llamaApi)
        setGasInfo({ chainId })
        cy.mount(
          <MockLoanTestWrapper llamaApi={llamaApi} market={market}>
            <DepositForm networks={llamaNetworks} />
          </MockLoanTestWrapper>,
        )

        if (validate) {
          checkSupplyInputValidation({ type: 'deposit', max: expected.max })
          cy.then(assertBlocked)
        }
        if (useMax) {
          cy.get('[data-testid="supply-deposit-input"] [data-testid="input-chip-100%"]').click()
          cy.get('[data-testid="supply-deposit-input"] input').should('have.attr', 'data-value', input.amount)
        } else {
          writeDepositForm({ amount: input.amount })
        }
        const blocked = !!controller || expected.solvencyPercent < SOLVENCY_THRESHOLDS.low
        checkDepositSubmit({
          buttonText: approved ? 'Deposit' : 'Approve & Deposit',
          withDisabledAlert: !!controller,
          solvencyPercent: expected.solvencyPercent,
          isMocked: true,
        })
        if (blocked) {
          cy.then(assertBlocked)
          return
        }
        checkSupplyActionInfoValues({ ...expected.actionInfo, isMocked: true })
        cy.then(assertPreSubmit)
        submitDepositForm({ confirmLowSolvency, assertBlocked, isMocked: true }).then(assertSubmit)
        checkSupplyFormReset({ type: 'deposit' })
      })
    },
  )
})
