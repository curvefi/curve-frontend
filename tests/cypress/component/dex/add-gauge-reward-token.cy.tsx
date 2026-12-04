import { AddRewardTokenForm } from '@/dex/features/add-gauge-reward-token/ui/AddRewardTokenForm'
import {
  checkRewardDistributorValidation,
  submitAddRewardTokenForm,
  writeRewardDistributor,
} from '@cy/support/helpers/dex/add-gauge-reward-token.helpers'
import { checkGaugeRewardBlocked, checkGaugeRewardSubmit } from '@cy/support/helpers/dex/gauge-management.helpers'
import { MockPoolTestWrapper } from '@cy/support/helpers/dex/MockPoolTestWrapper'
import { createAddRewardTokenScenario } from '@cy/support/helpers/dex/mocks/add-gauge-reward-token.mocks'
import { setGasInfo, setupMockedComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { globalLibs } from '@evm-ui/features/connect-wallet/lib/utils'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases = [
  { title: 'validates the distributor and adds a reward', rewardsAvailable: true },
  { title: 'blocks submissions when rewards are unavailable', rewardsAvailable: false },
]

describe('Add reward token form (mocked)', () => {
  beforeEach(setupMockedComponentTest)

  testCases.forEach(({ title, rewardsAvailable }) => {
    it(title, () => {
      const { curve, pool, input, assertPreSubmit, assertSubmit, assertBlocked } = createAddRewardTokenScenario({
        chainId,
        rewardsAvailable,
      })
      globalLibs.set('curveApi', curve)
      setGasInfo({ chainId })
      cy.mount(
        <MockPoolTestWrapper curve={curve} pool={pool}>
          <AddRewardTokenForm />
        </MockPoolTestWrapper>,
      )

      if (!rewardsAvailable) {
        checkGaugeRewardBlocked('add')
        cy.then(assertBlocked)
        return
      }
      checkRewardDistributorValidation()
      cy.then(assertBlocked)
      writeRewardDistributor(input.distributorId)
      checkGaugeRewardSubmit({ form: 'add', buttonText: 'Add Reward', isMocked: true })
      cy.then(assertPreSubmit)
      submitAddRewardTokenForm({ isMocked: true }).then(assertSubmit)
    })
  })
})
