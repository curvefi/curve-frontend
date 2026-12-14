import { DepositRewardForm } from '@/dex/features/deposit-gauge-reward/ui/DepositRewardForm'
import {
  checkDepositRewardReset,
  checkDepositRewardValidation,
  submitDepositRewardForm,
  writeDepositRewardForm,
} from '@cy/support/helpers/dex/deposit-gauge-reward.helpers'
import { checkGaugeRewardBlocked, checkGaugeRewardSubmit } from '@cy/support/helpers/dex/gauge-management.helpers'
import { MockPoolTestWrapper } from '@cy/support/helpers/dex/MockPoolTestWrapper'
import { createDepositRewardScenario } from '@cy/support/helpers/dex/mocks/deposit-gauge-reward.mocks'
import { setGasInfo, setupMockedComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { globalLibs } from '@evm-ui/features/connect-wallet/lib/utils'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases = [
  { title: 'validates amounts and submits an approved deposit', approved: true, useMax: false, validate: true },
  { title: 'approves and deposits a partial amount', approved: false, useMax: false, validate: false },
  { title: 'deposits the full wallet balance with Max', approved: true, useMax: true, validate: false },
]

describe('Deposit reward form (mocked)', () => {
  beforeEach(setupMockedComponentTest)

  testCases.forEach(({ title, approved, useMax, validate }) => {
    it(title, () => {
      const { curve, pool, input, expected, assertPreSubmit, assertSubmit, assertBlocked } =
        createDepositRewardScenario({ chainId, approved, useMax })
      globalLibs.set('curveApi', curve)
      setGasInfo({ chainId })
      cy.mount(
        <MockPoolTestWrapper curve={curve} pool={pool}>
          <DepositRewardForm />
        </MockPoolTestWrapper>,
      )

      if (validate) {
        checkDepositRewardValidation({ max: expected.max })
        checkGaugeRewardBlocked('deposit')
        cy.then(assertBlocked)
      }
      writeDepositRewardForm({ ...input, useMax })
      checkGaugeRewardSubmit({
        form: 'deposit',
        buttonText: approved ? 'Deposit' : 'Approve & Deposit',
        isMocked: true,
      })
      cy.then(assertPreSubmit)
      submitDepositRewardForm({ isMocked: true }).then(assertSubmit)
      checkDepositRewardReset()
    })
  })
})
