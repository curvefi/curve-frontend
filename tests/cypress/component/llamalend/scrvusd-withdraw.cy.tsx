import { ScrvUsdWithdrawForm } from '@/loan/components/PageCrvUsdStaking/ScrvUsdWithdrawForm'
import { MockLoanTestWrapper } from '@cy/support/helpers/llamalend/MockLoanTestWrapper'
import { createScrvUsdWithdrawScenario } from '@cy/support/helpers/llamalend/mocks/scrvusd.mocks'
import {
  checkScrvUsdActionInfoValues,
  checkScrvUsdFormReset,
  checkScrvUsdSubmitButton,
  readScrvUsdWithdrawBalance,
  selectMaxScrvUsdWithdraw,
  submitScrvUsdWithdrawForm,
  writeInvalidThenValidScrvUsdWithdraw,
} from '@cy/support/helpers/llamalend/scrvusd.helpers'
import {
  setupMockedLlamalendComponentTest,
  setGasInfo,
  setLlamaApi,
} from '@cy/support/helpers/llamalend/test-context.helpers'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum
const testCases = [
  { isFull: false, title: 'corrects an excessive amount and partially withdraws', buttonText: 'Withdraw' },
  { isFull: true, title: 'selects Max and redeems the full balance', buttonText: 'Redeem' },
] as const

describe('ScrvUsdWithdrawForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(({ isFull, title, buttonText }) => {
    it(title, () => {
      const { input, market, llamaApi, expected, assertPreSubmit, assertSubmit } = createScrvUsdWithdrawScenario({
        chainId,
        isFull,
      })
      setLlamaApi(llamaApi)
      setGasInfo({ chainId })

      cy.mount(
        <MockLoanTestWrapper llamaApi={llamaApi} market={market}>
          <ScrvUsdWithdrawForm network="ethereum" />
        </MockLoanTestWrapper>,
      )

      checkScrvUsdFormReset('withdraw')
      if (isFull) {
        readScrvUsdWithdrawBalance({ isMocked: true }).should('equal', input.amount)
        selectMaxScrvUsdWithdraw()
      } else {
        writeInvalidThenValidScrvUsdWithdraw({ invalidAmount: input.invalidAmount, validAmount: input.amount })
      }
      checkScrvUsdActionInfoValues({ type: 'withdraw', ...expected.actionInfo, isMocked: true })
      checkScrvUsdSubmitButton({ type: 'withdraw', buttonText, isMocked: true })

      cy.then(assertPreSubmit)
      submitScrvUsdWithdrawForm({ buttonText, isMocked: true }).then(assertSubmit)
      checkScrvUsdFormReset('withdraw')
      readScrvUsdWithdrawBalance({ isMocked: true }).should('equal', expected.remainingBalance)
    })
  })
})
