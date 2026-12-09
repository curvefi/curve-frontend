import { BigNumber } from 'bignumber.js'
import { isLeverageAllowed } from '@/llamalend/llama.utils'
import { oneBool } from '@cy/support/generators'
import {
  checkBorrowMoreDetailsLoaded,
  submitBorrowMoreForm,
  writeBorrowMoreForm,
} from '@cy/support/helpers/llamalend/forms/borrow-more.helpers'
import {
  checkLoanDetailsLoaded,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/forms/create-loan.helpers'
import {
  checkRepayDetailsLoaded,
  selectRepayToken,
  submitRepayForm,
  writeRepayLoanForm,
} from '@cy/support/helpers/llamalend/forms/repay.helpers'
import { getMarketLeverage } from '@cy/support/helpers/llamalend/kinds'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { getMarketTitle, oneLoanTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { setupRpcScenario } from '@cy/support/helpers/llamalend/scenario/rpc'
import { assertBorrowedMore } from '@cy/support/helpers/llamalend/scenario/rpc/assert/borrow-more'
import { assertLoanCreated } from '@cy/support/helpers/llamalend/scenario/rpc/assert/create-loan'
import { assertRepaid } from '@cy/support/helpers/llamalend/scenario/rpc/assert/repay'
import type { LoanForm } from '@cy/support/helpers/llamalend/scenario/types'
import { skipTestsAfterFailure } from '@cy/support/ui'
import { MarketType } from '@evm-ui/types/market'
import type { Decimal } from '@primitives/decimal.utils'
import { recordValues } from '@primitives/objects.utils'

const testCases = recordValues(MarketType).map(oneLoanTestMarket)
/**
 * Use one API mode because LlamaLend price caches are shared across generated market instances. Mixing API modes
 * lets earlier online markets warm the cache, making later offline assertions order-dependent.
 * */
const HAS_API = oneBool()

testCases.forEach(market => {
  const {
    chainId,
    controller,
    borrowed: { address: borrowedAddress, symbol: borrowedSymbol },
    loanAmounts: { collateral, borrow, borrowMore, repay },
  } = market
  const hasLeverage = !!isLeverageAllowed(chainId, controller)
  const hasBorrowMoreLeverage = !!getMarketLeverage(market)?.borrowMore
  describe(getMarketTitle(market), () => {
    skipTestsAfterFailure()

    const debtAfterBorrowMore = new BigNumber(borrow).plus(borrowMore).toFixed() as Decimal
    const debtAfterRepay = new BigNumber(debtAfterBorrowMore).minus(repay).toFixed() as Decimal

    const scenario = setupRpcScenario({ name: 'loan-integration', market, loan: 'new', hasApi: HAS_API })

    /**
     * Leverage disabled in the tests for now because it depends on Odos routes.
     * NOTE: (Odos has been discontinued and is dead)
     * It will soon be migrated to our own router API, so it will be easier to mock.
     */
    const leverageEnabled = hasLeverage && false

    const mount = (form: LoanForm) =>
      cy.mount(<LlamalendFormTest scenario={scenario} form={form} onPricesUpdated={cy.stub().as('onPricesUpdated')} />)

    it(`creates the loan`, () => {
      mount('create-loan')
      writeCreateLoanForm(scenario, { collateral, borrow, leverageEnabled, hasLeverage })
      checkLoanDetailsLoaded(scenario, { leverageEnabled })
      submitCreateLoanForm(scenario)
      assertLoanCreated(scenario, { debt: borrow })
    })

    it(`borrows more`, () => {
      mount('borrow-more')
      writeBorrowMoreForm(scenario, { debt: borrowMore, leverageEnabled, hasBorrowMoreLeverage }) // todo: implement add collateral in some markets
      checkBorrowMoreDetailsLoaded(scenario, {
        expectedCurrentDebt: borrow,
        expectedFutureDebt: debtAfterBorrowMore,
        leverageEnabled,
        borrowedSymbol,
      })
      submitBorrowMoreForm(scenario)
      assertBorrowedMore(scenario, { debt: debtAfterBorrowMore, leverageEnabled, hasLeverage: hasBorrowMoreLeverage })
    })

    it(`repays the loan`, () => {
      mount('repay')
      selectRepayToken({
        symbol: borrowedSymbol,
        tokenAddress: borrowedAddress,
        hasRepayTokenDropdown: !!getMarketLeverage(market)?.repayFromCollateral,
      })
      writeRepayLoanForm(scenario, { amount: repay })
      checkRepayDetailsLoaded(scenario, {
        debt: { current: debtAfterBorrowMore, future: debtAfterRepay, symbol: borrowedSymbol },
        leverageEnabled,
      })
      submitRepayForm(scenario)
      assertRepaid(scenario, { debt: debtAfterRepay })
    })
  })
})
