import type { Decimal } from '@primitives/decimal.utils'
import { decimalMinus, decimalMultiply, decimalSum } from '@ui/lib/decimal'
import {
  checkBorrowMoreDetailsLoaded,
  submitBorrowMoreForm,
  writeBorrowMoreForm,
} from '../../forms/borrow-more.helpers'
import {
  checkCollateralDetailsLoaded,
  getCollateralInput,
  submitCollateralAddForm,
  submitCollateralRemoveForm,
} from '../../forms/collateral.helpers'
import {
  checkLoanDetailsLoaded,
  getLeverageToggle,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '../../forms/create-loan.helpers'
import {
  checkRepayDetailsLoaded,
  selectRepayToken,
  submitRepayForm,
  writeRepayLoanForm,
} from '../../forms/repay.helpers'
import { getMarketLeverage } from '../../kinds'
import type { LoanTestMarket } from '../../markets.utils'
import type { LoanForm, RpcScenario } from '../types'
import { assertBorrowedMore } from './assert/borrow-more'
import { assertPositionClosed } from './assert/close'
import { assertCollateralChanged } from './assert/collateral'
import { assertLoanCreated } from './assert/create-loan'
import { assertRepaid } from './assert/repay'

/** One form of the loan flow: what to type, the details to expect, and the state it leaves on the fork */
type LoanFlowStep = {
  title: string
  form: LoanForm
  write: (scenario: RpcScenario) => unknown
  checkDetails: (scenario: RpcScenario) => unknown
  submit: (scenario: RpcScenario) => unknown
  assert: (scenario: RpcScenario) => unknown
}

/**
 * The loan's life on one fork, each step starting from the state the previous one left.
 * Amounts come from the market's loan amounts, so the expected values are exact.
 */
export const getLoanFlowSteps = (market: LoanTestMarket): LoanFlowStep[] => {
  const { collateral, borrow, borrowMore, repay } = market.loanAmounts
  const { address: borrowedAddress, symbol } = market.borrowed
  const leverage = getMarketLeverage(market)
  const createLeverage = getLeverageToggle(!!leverage)
  const borrowMoreLeverage = getLeverageToggle(!!leverage?.borrowMore)
  const repayToken = { symbol, tokenAddress: borrowedAddress, hasRepayTokenDropdown: !!leverage?.repayFromCollateral }

  const addedCollateral = decimalMultiply(collateral, '0.1')
  const removedCollateral = decimalMultiply(addedCollateral, '0.5')
  const collateralAfterAdd = decimalSum(collateral, addedCollateral)
  const collateralAfterRemove = decimalMinus(collateralAfterAdd, removedCollateral)
  const debtAfterBorrowMore = decimalSum(borrow, borrowMore)
  const debtAfterRepay = decimalMinus(debtAfterBorrowMore, repay)

  const collateralStep = (
    form: 'add-collateral' | 'remove-collateral',
    amount: Decimal,
    [current, future]: [Decimal, Decimal],
  ): LoanFlowStep => ({
    title: form === 'add-collateral' ? 'adds collateral' : 'removes collateral',
    form,
    write: () => getCollateralInput(`${form}-input`).type(amount),
    checkDetails: scenario => checkCollateralDetailsLoaded(scenario, { current, future }),
    submit: form === 'add-collateral' ? submitCollateralAddForm : submitCollateralRemoveForm,
    assert: scenario => assertCollateralChanged(scenario, { input: `${form}-input`, collateral: future }),
  })

  const repayStep = (title: string, amount: Decimal | 'max', [current, future]: [Decimal, Decimal]): LoanFlowStep => ({
    title,
    form: 'repay',
    write: scenario => {
      selectRepayToken(repayToken)
      writeRepayLoanForm(scenario, { amount })
    },
    checkDetails: scenario => {
      checkRepayDetailsLoaded(scenario, {
        debt: { current, future, symbol },
        leverageEnabled: false,
        closesPosition: amount === 'max',
      })
      // the max amount must take the full repay path, whether the debt token still needs an approval or not
      if (amount === 'max') cy.get('[data-testid="repay-submit-button"]').should('contain.text', 'Close Position')
    },
    submit: submitRepayForm,
    assert: scenario => (amount === 'max' ? assertPositionClosed(scenario) : assertRepaid(scenario, { debt: future })),
  })

  return [
    {
      title: 'creates the loan',
      form: 'create-loan',
      write: scenario => writeCreateLoanForm(scenario, { collateral, borrow, leverage: createLeverage }),
      checkDetails: scenario => checkLoanDetailsLoaded(scenario, { leverage: createLeverage }),
      submit: submitCreateLoanForm,
      assert: scenario => assertLoanCreated(scenario, { debt: borrow }),
    },
    {
      title: 'borrows more, unleveraged by default',
      form: 'borrow-more',
      write: scenario => writeBorrowMoreForm(scenario, { debt: borrowMore, leverage: borrowMoreLeverage }),
      checkDetails: scenario =>
        checkBorrowMoreDetailsLoaded(scenario, {
          expectedCurrentDebt: borrow,
          expectedFutureDebt: debtAfterBorrowMore,
          leverage: borrowMoreLeverage,
          borrowedSymbol: symbol,
        }),
      submit: submitBorrowMoreForm,
      assert: scenario => assertBorrowedMore(scenario, { debt: debtAfterBorrowMore, leverage: borrowMoreLeverage }),
    },
    collateralStep('add-collateral', addedCollateral, [collateral, collateralAfterAdd]),
    collateralStep('remove-collateral', removedCollateral, [collateralAfterAdd, collateralAfterRemove]),
    repayStep('repays part of the debt', repay, [debtAfterBorrowMore, debtAfterRepay]),
    repayStep('repays in full and closes the loan', 'max', [debtAfterRepay, '0']),
  ]
}
