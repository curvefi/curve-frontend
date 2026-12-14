import { getMarket, isMintMarket } from '@/llamalend/llama.utils'
import { TIMEOUTS } from '@cy/support/timeout-categories'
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
import { getMarketLeverage, isRunLeveraged, needsControllerApproval } from '../../kinds'
import type { LoanTestMarket } from '../../markets.utils'
import type { LoanForm, RpcScenario } from '../types'
import { assertBorrowedMore } from './assert/borrow-more'
import { assertCollateralChanged } from './assert/collateral'
import { assertLoanCreated } from './assert/create-loan'
import { assertRepaid, assertRepaidInFull } from './assert/repay'

/** One form of the loan flow: what to type, the details to expect, and the state it leaves on the fork */
type LoanFlowStep = {
  title: string
  form: LoanForm
  write: (scenario: RpcScenario) => unknown
  checkDetails: (scenario: RpcScenario) => unknown
  submit: (scenario: RpcScenario) => unknown
  assert: (scenario: RpcScenario) => unknown
}

type CollateralForm = 'add-collateral' | 'remove-collateral'

const COLLATERAL_STEPS: Record<
  CollateralForm,
  Pick<LoanFlowStep, 'title' | 'submit'> & { apply: (current: Decimal, amount: Decimal) => Decimal }
> = {
  'add-collateral': { title: 'adds collateral', submit: submitCollateralAddForm, apply: decimalSum },
  'remove-collateral': { title: 'removes collateral', submit: submitCollateralRemoveForm, apply: decimalMinus },
}

const readPositionCollateral = ({ market, userAddress }: RpcScenario) =>
  cy.then(TIMEOUTS['tenderly.contractRead'], async () => {
    const llamaMarket = getMarket(market.id)
    const { collateral } = isMintMarket(llamaMarket)
      ? await llamaMarket.userState(userAddress)
      : await llamaMarket.userPosition.userState(userAddress)
    return collateral as Decimal
  })

/**
 * The loan's life on one fork, each step starting from the state the previous one left.
 * Amounts come from the market's loan amounts. Only the collateral a leveraged loan buys is unknown beforehand, so the
 * flow reads the position's collateral from the fork once the loan is created.
 */
export const getLoanFlowSteps = (market: LoanTestMarket): LoanFlowStep[] => {
  const { collateral, borrow, borrowMore, repay } = market.loanAmounts
  const { address: borrowedAddress, symbol } = market.borrowed
  const leverage = getMarketLeverage(market)
  const createLeverage = getLeverageToggle(!!leverage, !!leverage && isRunLeveraged())
  // delegated zaps act for the user, so their first leveraged loan asks to approve the zap on the controller
  const createControllerApproved = !(createLeverage === 'on' && needsControllerApproval(market.kind))
  const borrowMoreLeverage = getLeverageToggle(!!leverage?.borrowMore)
  const repayToken = { symbol, tokenAddress: borrowedAddress, hasRepayTokenDropdown: !!leverage?.repayFromCollateral }

  const addedCollateral = decimalMultiply(collateral, '0.1')
  let positionCollateral: Decimal
  const debtAfterBorrowMore = decimalSum(borrow, borrowMore)
  const debtAfterRepay = decimalMinus(debtAfterBorrowMore, repay)

  const collateralStep = (form: CollateralForm, amount: Decimal): LoanFlowStep => {
    const { apply, ...step } = COLLATERAL_STEPS[form]
    return {
      ...step,
      form,
      write: () => getCollateralInput(`${form}-input`).type(amount),
      checkDetails: scenario =>
        checkCollateralDetailsLoaded(scenario, {
          current: positionCollateral,
          future: apply(positionCollateral, amount),
        }),
      assert: scenario => {
        positionCollateral = apply(positionCollateral, amount)
        assertCollateralChanged(scenario, { input: `${form}-input`, collateral: positionCollateral })
      },
    }
  }

  const repayStep = (title: string, amount: Decimal | 'max', [current, future]: [Decimal, Decimal]): LoanFlowStep => ({
    title,
    form: 'repay',
    write: scenario => {
      selectRepayToken(repayToken)
      writeRepayLoanForm(scenario, { amount })
    },
    checkDetails: scenario =>
      checkRepayDetailsLoaded(scenario, {
        debt: { current, future, symbol },
        leverageEnabled: false,
        closesPosition: amount === 'max',
      }),
    submit: submitRepayForm,
    assert: scenario => (amount === 'max' ? assertRepaidInFull(scenario) : assertRepaid(scenario, { debt: future })),
  })

  return [
    {
      title: 'creates the loan',
      form: 'create-loan',
      write: scenario =>
        writeCreateLoanForm(scenario, {
          collateral,
          borrow,
          leverage: createLeverage,
          waitForRoutes: createLeverage === 'on' && !!leverage?.routed,
        }),
      checkDetails: scenario =>
        checkLoanDetailsLoaded(
          { ...scenario, controllerApproved: createControllerApproved },
          // the price impact of a route is calculated from the API token prices
          { leverage: createLeverage, hasPriceImpact: scenario.hasApi || !leverage?.routed },
        ),
      submit: scenario => submitCreateLoanForm({ ...scenario, controllerApproved: createControllerApproved }),
      assert: scenario => {
        assertLoanCreated()
        readPositionCollateral(scenario).then(created => {
          positionCollateral = created
        })
      },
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
    collateralStep('add-collateral', addedCollateral),
    collateralStep('remove-collateral', decimalMultiply(addedCollateral, '0.5')),
    repayStep('repays part of the debt', repay, [debtAfterBorrowMore, debtAfterRepay]),
    repayStep('repays in full and closes the loan', 'max', [debtAfterRepay, '0']),
  ]
}
