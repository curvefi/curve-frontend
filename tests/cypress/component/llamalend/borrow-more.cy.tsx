import { BorrowMoreForm } from '@/llamalend/features/manage-loan/components/BorrowMoreForm'
import { oneDecimal } from '@cy/support/generators'
import { getActionValue } from '@cy/support/helpers/llamalend/action-info.helpers'
import {
  checkBorrowMoreDetailsLoaded,
  submitBorrowMoreForm,
  writeBorrowMoreForm,
} from '@cy/support/helpers/llamalend/borrow-more.helpers'
import {
  DEFAULT_CONTROLLER_APPROVAL_TEST_CASE,
  fakeCollateralEvents,
  ZAP_V2_OVER_LEGACY_LIMIT_CALLDATA,
} from '@cy/support/helpers/llamalend/mock-loan-test-data'
import { MockLoanTestWrapper } from '@cy/support/helpers/llamalend/MockLoanTestWrapper'
import { createBorrowMoreScenario } from '@cy/support/helpers/llamalend/mocks/borrow-more.mocks'
import {
  llamaNetworks,
  setupMockedLlamalendComponentTest,
  setGasInfo,
  setLlamaApi,
} from '@cy/support/helpers/llamalend/test-context.helpers'
import { MarketVersion } from '@evm-ui/types/market'
import { Chain } from '@primitives/network.utils'
import { constQ } from '@ui/features/queries/util'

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
        const { borrow, expectedCurrentDebt, expectedFutureDebt, llamaApi, market, assertPreSubmit, assertSubmit } =
          createBorrowMoreScenario({
            chainId,
            approved,
            collateral: userCollateral,
            leverage,
            leverageImplementation: leverage ? 'zapV2' : undefined,
            controllerApproved,
            marketVersion,
            routeCalldata,
          })

        setLlamaApi(llamaApi)
        setGasInfo({ chainId })

        cy.mount(
          <MockLoanTestWrapper llamaApi={llamaApi} market={market}>
            <BorrowMoreForm
              networks={llamaNetworks}
              onPricesUpdated={cy.spy()}
              collateralEvents={constQ(fakeCollateralEvents)}
            />
          </MockLoanTestWrapper>,
        )
        writeBorrowMoreForm({
          debt: borrow,
          userCollateral,
          hasLeverageManagement: leverage,
          leverageEnabled: leverage,
          waitForRoutes: leverage,
          isMocked: true,
        })
        // enabled once the debounced inputs apply, so the details below are for the typed values
        cy.get('[data-testid="borrow-more-submit-button"]').should('be.enabled').and('have.text', buttonText)
        checkBorrowMoreDetailsLoaded({
          expectedCurrentDebt,
          expectedFutureDebt,
          leverageEnabled: leverage,
          borrowedSymbol: 'crvUSD',
          controllerApproved,
          isMocked: true,
        })
        if (leverage) {
          getActionValue('borrow-leverage', 'mock.simulation')
            .should('be.a', 'string')
            .then(future => getActionValue('leverage', 'mock.simulation').should('equal', future))
          getActionValue('borrow-leverage', 'mock.contractRead', 'previous')
            .should('be.a', 'string')
            .then(current => getActionValue('leverage', 'mock.contractRead', 'previous').should('equal', current))
        }
        cy.then(assertPreSubmit)
        submitBorrowMoreForm({ controllerApproved, isMocked: true }).then(assertSubmit)
      })
    },
  )
})
