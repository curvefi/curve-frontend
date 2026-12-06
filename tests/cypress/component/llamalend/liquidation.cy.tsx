/* eslint-disable @typescript-eslint/no-unused-expressions */
import { getUserStateKey } from '@/llamalend/queries/user/user-state.query'
import { oneInt } from '@cy/support/generators'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { TEST_ADDRESS } from '@cy/support/helpers/llamalend/mock-loan-test-data'
import { seedCrvUsdBalance } from '@cy/support/helpers/llamalend/query-cache.helpers'
import {
  checkRepayDetailsLoaded,
  submitRepayForm,
  writeRepayLoanForm,
} from '@cy/support/helpers/llamalend/repay-loan.helpers'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import {
  checkClosePositionDetailsLoaded,
  checkResetPositionDetailsLoaded,
  checkResetPositionInputsLoaded,
  checkResetPositionMinimumWalletMessage,
  checkResetPositionWalletAmount,
  clickResetPositionMinimumWalletAmount,
  submitClosePositionForm,
  submitResetPositionForm,
  writeResetPositionWalletAmount,
} from '@cy/support/helpers/llamalend/soft-liquidation.helpers'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { queryClient } from '@ui/features/queries/query-client'

const CHAIN_ID = 1
const testCases = [
  { approved: true, title: 'fills and submits (already approved)' },
  { approved: false, title: 'fills, approves, and submits' },
]

describe('Soft Liquidation Forms (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  describe('ImproveHealthForm', () => {
    testCases.forEach(({ approved, title }: { approved: boolean; title: string }) => {
      it(title, () => {
        const scenario = setupMockedScenario('improve-health', { chainId: CHAIN_ID, approved })
        const { borrow, debt, debtAfterImprove, assert } = scenario

        seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: borrow })

        cy.mount(<LlamalendFormTest scenario={scenario} form="improve-health" />)

        writeRepayLoanForm(scenario, { amount: borrow })
        checkRepayDetailsLoaded(scenario, {
          debt: { current: debt, future: debtAfterImprove, symbol: 'crvUSD' },
          isPriceChanged: false,
        })
        cy.get('[data-testid="repay-submit-button"]').should('not.be.disabled')

        cy.then(assert.improveHealth.beforeSubmit)
        submitRepayForm(scenario).then(assert.improveHealth.afterSubmit)
      })
    })
  })

  describe('ClosePositionForm', () => {
    it('blocks direct submission when wallet funds are insufficient', () => {
      const scenario = setupMockedScenario('close', { chainId: CHAIN_ID, approved: true })
      const { market, stubs } = scenario
      market.userState = cy.stub().resolves({ collateral: '1', stablecoin: '0', debt: '100' })
      market.wallet.balances = cy.stub().resolves({ collateral: '1', stablecoin: '0' })

      cy.mount(<LlamalendFormTest scenario={scenario} form="close" />)

      cy.get('[data-testid="close-position-submit-button"]').should('be.disabled').closest('form').submit()
      cy.then(() => {
        expect(stubs.selfLiquidateApprove).to.not.have.been.called
        expect(stubs.selfLiquidate).to.not.have.been.called
      })
    })

    testCases.forEach(({ approved, title }: { approved: boolean; title: string }) => {
      it(title, () => {
        const scenario = setupMockedScenario('close', { chainId: CHAIN_ID, approved })
        const { debt, assert } = scenario

        seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: `${oneInt(15, 90)}` })

        cy.mount(<LlamalendFormTest scenario={scenario} form="close" />)

        checkClosePositionDetailsLoaded(scenario, { debt })

        cy.then(assert.close.beforeSubmit)
        submitClosePositionForm(scenario).then(assert.close.afterSubmit)
      })
    })
  })

  describe('ResetPositionForm', () => {
    it('revalidates updated converted collateral without replacing the wallet input', () => {
      const scenario = setupMockedScenario('reset', { chainId: CHAIN_ID, approved: true })
      const { convertedBorrowed, debt, market, moreUserBorrowed, stubs } = scenario
      seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: moreUserBorrowed })
      cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)
      checkResetPositionInputsLoaded({ convertedBorrowed })
      writeResetPositionWalletAmount({ amount: moreUserBorrowed })
      cy.get('[data-testid="reset-position-submit-button"]').should('not.be.disabled')

      cy.then(() =>
        queryClient.setQueryData(
          [getUserStateKey({ chainId: CHAIN_ID, marketId: market.id, userAddress: TEST_ADDRESS })],
          { collateral: '10', convertedBorrowed: '8500', debt },
        ),
      )

      cy.get('[data-testid="reset-position-input-converted-borrowed"] input').should('have.value', '8500')
      checkResetPositionWalletAmount({ amount: moreUserBorrowed })
      cy.get('[data-testid="reset-position-input-user-borrowed"]').should(
        'contain.text',
        'Use the close tab to fully repay and close this position',
      )
      cy.get('[data-testid="reset-position-submit-button"]').should('be.disabled').closest('form').submit()
      cy.then(() => expect(stubs.repay).to.not.have.been.called)
    })

    testCases.forEach(({ approved, title }: { approved: boolean; title: string }) => {
      it(title, () => {
        const scenario = setupMockedScenario('reset', { chainId: CHAIN_ID, approved })
        const { convertedBorrowed, debt, expected, futureDebt, stubs, userBorrowed, assert } = scenario

        seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: userBorrowed })
        cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)

        checkResetPositionInputsLoaded({ convertedBorrowed })
        cy.get('[data-testid="reset-position-submit-button"]').should('be.disabled')

        clickResetPositionMinimumWalletAmount(scenario)
        checkResetPositionWalletAmount({ amount: userBorrowed })
        if (approved) {
          cy.wrap(stubs.estimateGasRepay).should('have.been.calledWithExactly', ...expected.estimateGas)
        } else {
          cy.wrap(stubs.estimateGasRepayApprove).should('have.been.calledWithExactly', ...expected.estimateGasApprove)
        }
        checkResetPositionDetailsLoaded(scenario, { debt: { current: debt, future: futureDebt, symbol: 'crvUSD' } })
        cy.get('[data-testid="reset-position-submit-button"]', TIMEOUTS['mock.simulation']).should('not.be.disabled')

        cy.then(assert.beforeSubmit)
        submitResetPositionForm(scenario, { message: expected.successMessage }).then(assert.afterSubmit)
        checkResetPositionInputsLoaded({ convertedBorrowed })
      })
    })

    it('blocks reset when repay with shrink is not available', () => {
      const scenario = setupMockedScenario('reset', { chainId: CHAIN_ID, approved: true, isResetAvailable: false })
      const { convertedBorrowed, expected, stubs, userBorrowed } = scenario

      seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: userBorrowed })
      cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)

      checkResetPositionInputsLoaded({ convertedBorrowed })
      writeResetPositionWalletAmount({ amount: userBorrowed })

      cy.get('[data-testid="loan-form-errors"]', TIMEOUTS['ui.render'])
        .should(
          'contain.text',
          'Reset is only available for soft-liquidation positions with enough non-converted bands',
        )
        .and('not.contain.text', 'Reset availability must be loaded')
        .and('not.contain.text', 'Minimum reset amount must be loaded')
      cy.get('[data-testid="reset-position-submit-button"]').should('be.disabled')

      cy.then(() => {
        expect(stubs.isRepayWithShrinkAvailable).to.have.been.calledWithExactly(...expected.isAvailable)
        expect(stubs.tokensToShrink).to.have.been.calledWithExactly(...expected.tokensToShrink)
        expect(stubs.repayHealth).to.not.have.been.called
        expect(stubs.repayPrices).to.not.have.been.called
        expect(stubs.repayIsApproved).to.not.have.been.called
        expect(stubs.estimateGasRepay).to.not.have.been.called
        expect(stubs.estimateGasRepayApprove).to.not.have.been.called
        expect(stubs.repay).to.not.have.been.called
      })
    })

    it('allows empty wallet amount when no wallet tokens are required', () => {
      const scenario = setupMockedScenario('reset', { chainId: CHAIN_ID, approved: true, minBorrowed: '0' })
      const { convertedBorrowed, debt, getExpected, getFutureDebt, stubs } = scenario
      const expected = getExpected('0')

      seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: '0' })
      cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)

      checkResetPositionInputsLoaded({ convertedBorrowed })
      cy.wrap(stubs.estimateGasRepay).should('have.been.calledWithExactly', ...expected.estimateGas)
      checkResetPositionDetailsLoaded(scenario, {
        debt: { current: debt, future: getFutureDebt('0'), symbol: 'crvUSD' },
      })
      cy.get('[data-testid="reset-position-submit-button"]', TIMEOUTS['ui.render'])
        .should('not.be.disabled')
        .and('contain.text', 'Reset position')
        .and('not.contain.text', 'Approve')

      cy.wrap(stubs.repayHealth).should('have.been.calledWithExactly', ...expected.health)
      cy.then(() => {
        expect(stubs.futureRates).to.have.been.calledWithExactly(...expected.futureRates)
        expect(stubs.tokensToShrink).to.have.been.calledWithExactly(...expected.tokensToShrink)
        expect(stubs.repayHealth).to.have.been.calledWithExactly(...expected.health)
        expect(stubs.repayPrices).to.have.been.calledWithExactly(...expected.prices)
        expect(stubs.repayIsApproved).to.have.been.calledWithExactly(...expected.isApproved)
        expect(stubs.estimateGasRepayApprove).to.not.have.been.called
        expect(stubs.estimateGasRepay).to.have.been.calledWithExactly(...expected.estimateGas)
      })

      submitResetPositionForm(scenario, { message: expected.successMessage }).then(() => {
        expect(stubs.repayIsApproved).to.have.been.calledWithExactly(...expected.isApproved)
        expect(stubs.estimateGasRepayApprove).to.not.have.been.called
        expect(stubs.repayApprove).to.not.have.been.called
        expect(stubs.repay).to.have.been.calledWithExactly(...expected.submit)
      })
    })

    it('requires the minimum wallet amount', () => {
      const scenario = setupMockedScenario('reset', { chainId: CHAIN_ID, approved: true })
      const { belowMinBorrowed, convertedBorrowed, minBorrowed } = scenario

      seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: minBorrowed })
      cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)

      checkResetPositionInputsLoaded({ convertedBorrowed })
      checkResetPositionMinimumWalletMessage()
      writeResetPositionWalletAmount({ amount: belowMinBorrowed })

      cy.get('[data-testid="reset-position-input-user-borrowed"]')
        .should('contain.text', 'Add at least')
        .and('contain.text', 'from wallet to reset this position')
      cy.get('[data-testid="reset-position-submit-button"]').should('be.disabled')
    })

    it('allows more than the minimum wallet amount', () => {
      const scenario = setupMockedScenario('reset', { chainId: CHAIN_ID, approved: true })
      const { convertedBorrowed, debt, getExpected, getFutureDebt, moreUserBorrowed, stubs } = scenario
      const expected = getExpected(moreUserBorrowed)

      seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: moreUserBorrowed })
      cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)

      checkResetPositionInputsLoaded({ convertedBorrowed })
      writeResetPositionWalletAmount({ amount: moreUserBorrowed })
      cy.wrap(stubs.estimateGasRepay).should('have.been.calledWithExactly', ...expected.estimateGas)
      checkResetPositionDetailsLoaded(scenario, {
        debt: { current: debt, future: getFutureDebt(moreUserBorrowed), symbol: 'crvUSD' },
      })
      cy.get('[data-testid="reset-position-submit-button"]', TIMEOUTS['mock.simulation']).should('not.be.disabled')

      cy.wrap(stubs.repayHealth).should('have.been.calledWithExactly', ...expected.health)
      cy.then(() => {
        expect(stubs.futureRates).to.have.been.calledWithExactly(...expected.futureRates)
        expect(stubs.repayHealth).to.have.been.calledWithExactly(...expected.health)
        expect(stubs.repayPrices).to.have.been.calledWithExactly(...expected.prices)
        expect(stubs.repayIsApproved).to.have.been.calledWithExactly(...expected.isApproved)
      })

      submitResetPositionForm(scenario, { message: expected.successMessage }).then(() => {
        expect(stubs.estimateGasRepay).to.have.been.calledWithExactly(...expected.estimateGas)
        expect(stubs.repay).to.have.been.calledWithExactly(...expected.submit)
      })
    })

    it('requires the wallet amount to be within the user balance', () => {
      const scenario = setupMockedScenario('reset', { chainId: CHAIN_ID, approved: true })
      const { convertedBorrowed, moreUserBorrowed, userBorrowed } = scenario

      seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: userBorrowed, max: userBorrowed })
      cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)

      checkResetPositionInputsLoaded({ convertedBorrowed })
      writeResetPositionWalletAmount({ amount: moreUserBorrowed })

      cy.get('[data-testid="reset-position-input-user-borrowed"]')
        .should('contain.text', 'The maximum reset amount is')
        .and('contain.text', '1k')
      cy.get('[data-testid="reset-position-submit-button"]').should('be.disabled')
    })

    it('blocks full repay through reset', () => {
      const scenario = setupMockedScenario('reset', { chainId: CHAIN_ID, approved: true })
      const { convertedBorrowed, fullRepayUserBorrowed } = scenario

      seedCrvUsdBalance({ chainId: CHAIN_ID, addresses: [TEST_ADDRESS], min: fullRepayUserBorrowed })
      cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)

      checkResetPositionInputsLoaded({ convertedBorrowed })
      writeResetPositionWalletAmount({ amount: fullRepayUserBorrowed })

      cy.get('[data-testid="reset-position-input-user-borrowed"]').should(
        'contain.text',
        'Use the close tab to fully repay and close this position',
      )
      cy.get('[data-testid="reset-position-submit-button"]').should('be.disabled')
    })
  })
})
