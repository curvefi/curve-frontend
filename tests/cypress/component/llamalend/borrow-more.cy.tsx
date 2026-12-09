import { oneDecimal } from '@cy/support/generators'
import {
  checkBorrowMoreDetailsLoaded,
  submitBorrowMoreForm,
  writeBorrowMoreForm,
} from '@cy/support/helpers/llamalend/forms/borrow-more.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import { setupMockedScenario } from '@cy/support/helpers/llamalend/scenario/mocked'
import {
  DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
  ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
} from '@cy/support/helpers/llamalend/scenario/mocked/llama-api.mocks'
import { setupMockedLlamalendComponentTest } from '@cy/support/helpers/llamalend/test-context.helpers'
import { MarketVersion } from '@evm-ui/types/market'
import { Chain } from '@primitives/network.utils'

const chainId = Chain.Ethereum

const testCases = [
  ...[
    {
      ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
      approved: true,
      title: 'fills and submits (already approved)',
      withCollateral: false,
      buttonText: 'Borrow More',
    },
    {
      ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
      approved: false,
      title: 'fills, approves, and submits',
      withCollateral: false,
      buttonText: 'Approve & Borrow More',
    },
    {
      ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
      approved: true,
      title: 'fills with collateral and submits',
      withCollateral: true,
      buttonText: 'Add & Borrow More',
    },
    {
      ...DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
      approved: false,
      title: 'fills with collateral, approves and submits',
      withCollateral: true,
      buttonText: 'Approve, Add & Borrow More',
    },
  ].flatMap(testCase => [
    { ...testCase, leverage: false },
    { ...testCase, title: `${testCase.title} with zapV2 leverage`, leverage: true },
  ]),
  {
    title: 'approves delegation and borrows more on LLv2 with oversized calldata',
    approved: true,
    withCollateral: false,
    buttonText: 'Approve & Borrow More',
    leverage: true,
    controllerApproved: false,
    marketVersion: MarketVersion.v2,
    routeCalldata: ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
  },
]

describe('BorrowMoreForm (mocked)', () => {
  beforeEach(setupMockedLlamalendComponentTest)

  testCases.forEach(
    ({
      approved,
      title,
      withCollateral,
      leverage,
      buttonText,
      controllerApproved = true,
      marketVersion,
      routeCalldata,
    }) => {
      it(title, () => {
        const userCollateral = withCollateral ? oneDecimal(0.01, 0.5, 3) : undefined
        const scenario = setupMockedScenario('borrow-more', {
          chainId,
          approved,
          collateral: userCollateral,
          leverage,
          leverageImplementation: leverage ? 'zapV2' : undefined,
          controllerApproved,
          marketVersion,
          routeCalldata,
        })
        const { borrow, expectedCurrentDebt, expectedFutureDebt, assert } = scenario

        cy.mount(<LlamalendFormTest scenario={scenario} form="borrow-more" />)
        writeBorrowMoreForm(scenario, {
          debt: borrow,
          userCollateral,
          hasBorrowMoreLeverage: leverage,
          leverageEnabled: leverage,
          waitForRoutes: leverage,
        })
        // enabled once the debounced inputs apply, so the details below are for the typed values
        cy.get('[data-testid="borrow-more-submit-button"]').should('be.enabled').and('have.text', buttonText)
        checkBorrowMoreDetailsLoaded(scenario, {
          expectedCurrentDebt,
          expectedFutureDebt,
          leverageEnabled: leverage,
          borrowedSymbol: 'crvUSD',
          controllerApproved,
        })
        cy.then(assert.beforeSubmit)
        submitBorrowMoreForm(scenario, { controllerApproved }).then(assert.afterSubmit)
      })
    },
  )
})
