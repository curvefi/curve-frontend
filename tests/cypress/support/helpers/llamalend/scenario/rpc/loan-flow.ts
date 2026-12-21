import { getUserPositionImplementation } from '@/llamalend/queries/market/market.query-helpers'
import { oneOf } from '@cy/support/generators'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import { decimalDiv, decimalMinus, decimalMultiply, decimalRound, decimalSum, ZERO } from '@ui/lib/decimal'
import { setSlippage } from '../../action-info.helpers'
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
  getLeverageMode,
  type LeverageMode,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '../../forms/create-loan.helpers'
import {
  checkRepayDetailsLoaded,
  selectRepayToken,
  submitRepayForm,
  writeRepayLoanForm,
} from '../../forms/repay.helpers'
import {
  getAvailableLeverageSpec,
  isCreateLoanLeverageAvailable,
  isLeveragedBorrowMoreAvailable,
  isRunLeverageEnabled,
  needsControllerApproval,
} from '../../kinds'
import type { LoanTestMarket } from '../../markets.utils'
import type { LoanForm, RepayFrom, RpcScenario } from '../types'
import { assertBorrowedMore } from './assert/borrow-more'
import { assertCollateralChanged } from './assert/collateral'
import { assertRepaid, assertRepaidInFull } from './assert/repay'

type LoanFlowStep = {
  title: string
  form: LoanForm
  write: (scenario: RpcScenario) => unknown
  checkDetails: (scenario: RpcScenario) => unknown
  submit: (scenario: RpcScenario) => unknown
  assert: (scenario: RpcScenario) => unknown
}
type CollateralForm = 'add-collateral' | 'remove-collateral'
type Position = { collateral: Decimal; debt: Decimal }

const COLLATERAL_STEPS: Record<
  CollateralForm,
  Pick<LoanFlowStep, 'title' | 'submit'> & { apply: (current: Decimal, amount: Decimal) => Decimal }
> = {
  'add-collateral': { title: 'adds collateral', submit: submitCollateralAddForm, apply: decimalSum },
  'remove-collateral': { title: 'removes collateral', submit: submitCollateralRemoveForm, apply: decimalMinus },
}

/** Interest the debt can gain between two reads of the fork */
const INTEREST_TOLERANCE = 0.01
const ADDED_COLLATERAL_SHARE = '0.1'
const REMOVED_COLLATERAL_SHARE = '0.5'
/** How far a repay from the collateral can land from the borrow more amount: swap fees and price changes since the loan was created */
const SWAP_DEBT_TOLERANCE = '0.05'
/**
 * Routes are quoted on mainnet but run on the fork, which drifts away from it: earlier steps swap through the same
 * pools and nothing trades them back. Correlated markets default to 0.03% slippage, tha can be less than that drift.
 */
const FORK_SLIPPAGE = '1'

/** Interest only adds to the debt, so it can't be below what the step expects */
const expectDebt = (debt: Decimal, expected: Decimal) =>
  expect(Number(debt)).to.be.within(Number(expected), Number(expected) + INTEREST_TOLERANCE)

const readPosition = ({ market, userAddress }: RpcScenario) =>
  cy.then(TIMEOUTS['tenderly.contractRead'], async () => {
    const { collateral, debt } = await getUserPositionImplementation(market.id).userState(userAddress)
    return { collateral, debt } as Position
  })

/**
 * The loan's life on one fork, each step starting from the position the previous one left on the fork.
 * Amounts come from the market's loan amounts. The loan is repaid in part, then closed: from the wallet without leverage,
 * otherwise one of the two from the collateral, picked from the seed.
 */
export const getLoanFlowSteps = (market: LoanTestMarket): LoanFlowStep[] => {
  const { collateral, borrow, borrowMore, repay } = market.loanAmounts
  const { symbol } = market.borrowed
  const repayTokens: Record<RepayFrom, LoanTestMarket['borrowed']> = {
    wallet: market.borrowed,
    collateral: market.collateral,
  }
  const availableLeverageSpec = getAvailableLeverageSpec(market)
  const isLeverageAvailable = isCreateLoanLeverageAvailable(market)
  const createLeverageMode = getLeverageMode(isLeverageAvailable, isLeverageAvailable && isRunLeverageEnabled())
  const isLeveraged = createLeverageMode === 'on'
  const isBorrowMoreLeverageAvailable = isLeveragedBorrowMoreAvailable(market)
  const borrowMoreLeverageMode = getLeverageMode(
    isBorrowMoreLeverageAvailable,
    isLeveraged && isBorrowMoreLeverageAvailable,
  )
  const createControllerApproved = !(isLeveraged && needsControllerApproval(market.kind))
  // the price impact of a route is calculated from the API token prices
  const hasPriceImpact = ({ hasApi }: RpcScenario) => hasApi || !availableLeverageSpec?.routed

  // with leverage, the seed repays part from one source and closes from the other, so runs cover both orders
  const [partialRepayFrom, closeFrom] = isLeveraged
    ? oneOf<[RepayFrom, RepayFrom]>(['collateral', 'wallet'], ['wallet', 'collateral'])
    : (['wallet', 'wallet'] as const)

  const addedCollateral = decimalMultiply(collateral, ADDED_COLLATERAL_SHARE)
  let position: Position

  /** Reads the position the step left on the fork, checks it, and starts the next step from it */
  const readNextPosition = (scenario: RpcScenario, check: (next: Position, previous: Position) => void) =>
    readPosition(scenario).then(next => {
      check(next, position)
      position = next
      return next
    })
  /** Collateral worth about the borrow more amount, at the price the leveraged loan bought it */
  let collateralToRepay: Decimal

  const partialRepays: Record<
    RepayFrom,
    { title: string; getAmount: () => Decimal; getFutureDebt: () => Decimal; futureTolerance?: Decimal }
  > = {
    wallet: {
      title: 'repays part of the debt from the wallet',
      getAmount: () => repay,
      getFutureDebt: () => decimalMinus(position.debt, repay),
    },
    collateral: {
      title: 'repays part of the debt from the collateral',
      getAmount: () => collateralToRepay,
      getFutureDebt: () => decimalMinus(position.debt, borrowMore),
      futureTolerance: decimalMultiply(borrowMore, SWAP_DEBT_TOLERANCE),
    },
  }

  const collateralStep = (form: CollateralForm, amount: Decimal): LoanFlowStep => {
    const { apply, ...step } = COLLATERAL_STEPS[form]
    return {
      ...step,
      form,
      write: () => getCollateralInput(`${form}-input`).type(amount),
      checkDetails: scenario =>
        checkCollateralDetailsLoaded(scenario, {
          current: position.collateral,
          future: apply(position.collateral, amount),
        }),
      assert: scenario => {
        readNextPosition(scenario, (next, previous) => {
          expect(Number(next.collateral)).to.equal(Number(apply(previous.collateral, amount)))
          expectDebt(next.debt, previous.debt)
        }).then(next => assertCollateralChanged(scenario, { input: `${form}-input`, collateral: next.collateral }))
      },
    }
  }

  const repayStep = ({
    title,
    from,
    getAmount,
    getFutureDebt,
    futureTolerance,
  }: {
    title: string
    from: RepayFrom
    getAmount: () => Decimal | 'max'
    getFutureDebt: () => Decimal
    futureTolerance?: Decimal
  }): LoanFlowStep => {
    const { symbol: repaySymbol, address: tokenAddress } = repayTokens[from]
    const routed = from === 'collateral' && !!availableLeverageSpec?.routed
    return {
      title,
      form: 'repay',
      write: scenario => {
        selectRepayToken({
          symbol: repaySymbol,
          tokenAddress,
          hasRepayTokenDropdown: !!availableLeverageSpec?.repayFromCollateral,
        })
        writeRepayLoanForm(scenario, { amount: getAmount(), waitForRoutes: routed })
        if (routed) setSlippage(FORK_SLIPPAGE)
      },
      checkDetails: scenario =>
        checkRepayDetailsLoaded(scenario, {
          debt: { current: position.debt, future: getFutureDebt(), symbol, futureTolerance },
          showLeverageDetails: routed, // the legacy mint deleverage shows no leverage details
          closesPosition: getAmount() === 'max',
          hasPriceImpact: hasPriceImpact(scenario),
        }),
      submit: submitRepayForm,
      assert: scenario => {
        if (getAmount() === 'max') {
          readPosition(scenario).then(({ collateral, debt }) =>
            expect([+collateral, +debt], 'collateral and debt left').to.deep.equal([0, 0]),
          )
          return assertRepaidInFull(scenario)
        }
        const futureDebt = getFutureDebt()
        readNextPosition(scenario, (next, previous) => {
          if (futureTolerance) expect(Number(next.debt)).to.be.closeTo(Number(futureDebt), Number(futureTolerance))
          else expectDebt(next.debt, futureDebt)
          if (from === 'collateral') expect(Number(next.collateral)).to.be.lessThan(Number(previous.collateral))
          else expect(next.collateral).to.equal(previous.collateral)
        }).then(next => assertRepaid(scenario, { debt: next.debt }))
      },
    }
  }

  return [
    {
      title: 'creates the loan',
      form: 'create-loan',
      write: scenario => {
        writeCreateLoanForm(scenario, {
          collateral,
          borrow,
          leverageMode: createLeverageMode,
          waitForRoutes: isLeveraged && !!availableLeverageSpec?.routed,
        })
        if (isLeveraged) setSlippage(FORK_SLIPPAGE)
      },
      checkDetails: scenario =>
        checkLoanDetailsLoaded(
          { ...scenario, controllerApproved: createControllerApproved },
          { leverageMode: createLeverageMode, hasPriceImpact: hasPriceImpact(scenario) },
        ),
      submit: scenario => submitCreateLoanForm({ ...scenario, controllerApproved: createControllerApproved }),
      assert: scenario => {
        readNextPosition(scenario, next => {
          expectDebt(next.debt, borrow)
          if (!isLeveraged) expect(Number(next.collateral)).to.equal(Number(collateral))
          collateralToRepay = decimalRound(
            decimalDiv(decimalMultiply(decimalMinus(next.collateral, collateral), borrowMore), borrow),
            market.collateral.decimals,
          )
        })
      },
    },
    {
      title: (
        {
          on: 'borrows more with leverage',
          off: 'borrows more without leverage',
          unavailable: 'borrows more',
        } satisfies Record<LeverageMode, string>
      )[borrowMoreLeverageMode],
      form: 'borrow-more',
      write: scenario => {
        writeBorrowMoreForm(scenario, {
          debt: borrowMore,
          leverageMode: borrowMoreLeverageMode,
          waitForRoutes: borrowMoreLeverageMode === 'on' && !!availableLeverageSpec?.routed,
        })
        if (borrowMoreLeverageMode === 'on') setSlippage(FORK_SLIPPAGE)
      },
      checkDetails: scenario =>
        checkBorrowMoreDetailsLoaded(scenario, {
          expectedCurrentDebt: position.debt,
          expectedFutureDebt: decimalSum(position.debt, borrowMore),
          leverageMode: borrowMoreLeverageMode,
          borrowedSymbol: symbol,
          hasPriceImpact: hasPriceImpact(scenario),
        }),
      submit: submitBorrowMoreForm,
      assert: scenario => {
        readNextPosition(scenario, (next, previous) => {
          expectDebt(next.debt, decimalSum(previous.debt, borrowMore))
          // only leverage swaps the borrowed tokens into collateral, otherwise they go to the wallet
          expect(Number(next.collateral) > Number(previous.collateral), 'collateral increased').to.equal(
            borrowMoreLeverageMode === 'on',
          )
        }).then(next => assertBorrowedMore(scenario, { debt: next.debt, leverageMode: borrowMoreLeverageMode }))
      },
    },
    collateralStep('add-collateral', addedCollateral),
    collateralStep('remove-collateral', decimalMultiply(addedCollateral, REMOVED_COLLATERAL_SHARE)),
    repayStep({ from: partialRepayFrom, ...partialRepays[partialRepayFrom] }),
    repayStep({
      title: (
        {
          wallet: 'closes the loan from the wallet',
          collateral: 'closes the loan by selling the collateral',
        } satisfies Record<RepayFrom, string>
      )[closeFrom],
      from: closeFrom,
      getAmount: () => 'max',
      getFutureDebt: () => ZERO,
    }),
  ]
}
