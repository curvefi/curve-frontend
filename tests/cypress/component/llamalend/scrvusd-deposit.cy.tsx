import { ScrvUsdDepositForm } from '@/loan/components/PageCrvUsdStaking/ScrvUsdDepositForm'
import { MockLoanTestWrapper } from '@cy/support/helpers/llamalend/MockLoanTestWrapper'
import { createScrvUsdDepositScenario } from '@cy/support/helpers/llamalend/mocks/scrvusd.mocks'
import {
  checkScrvUsdActionInfoValues,
  checkScrvUsdFormReset,
  checkScrvUsdSubmitButton,
  setScrvUsdInfiniteAllowance,
  submitScrvUsdDepositForm,
  writeInvalidThenValidScrvUsdDeposit,
  writeScrvUsdDepositForm,
} from '@cy/support/helpers/llamalend/scrvusd.helpers'
import {
  setupMockedLlamalendComponentTest,
  setGasInfo,
  setLlamaApi,
} from '@cy/support/helpers/llamalend/test-context.helpers'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases = [
  { approved: true, title: 'fills and submits an approved deposit' },
  { approved: false, title: 'corrects an excessive amount, approves, and deposits' },
]

describe('ScrvUsdDepositForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ approved, title }) => {
    it(title, () => {
      const { input, market, llamaApi, expected, assertPreSubmit, assertSubmit } = createScrvUsdDepositScenario({
        chainId,
        approved,
      })
      setLlamaApi(llamaApi)
      setGasInfo({ chainId })

      cy.mount(
        <MockLoanTestWrapper llamaApi={llamaApi} market={market}>
          <ScrvUsdDepositForm network="ethereum" />
        </MockLoanTestWrapper>,
      )

      checkScrvUsdFormReset('deposit')
      if (approved) writeScrvUsdDepositForm({ amount: input.amount })
      else writeInvalidThenValidScrvUsdDeposit({ invalidAmount: input.invalidAmount, validAmount: input.amount })
      setScrvUsdInfiniteAllowance({ approveInfinite: input.approveInfinite })
      checkScrvUsdActionInfoValues({ type: 'deposit', ...expected.actionInfo, isMocked: true })
      checkScrvUsdSubmitButton({
        type: 'deposit',
        buttonText: approved ? 'Deposit' : 'Approve & Deposit',
        isMocked: true,
      })

      cy.then(assertPreSubmit)
      submitScrvUsdDepositForm({ isMocked: true }).then(assertSubmit)
      checkScrvUsdFormReset('deposit')
    })
  })
})
