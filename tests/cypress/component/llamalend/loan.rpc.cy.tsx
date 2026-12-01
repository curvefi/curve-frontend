import { BigNumber } from 'bignumber.js'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { isLeverageAllowed } from '@/llamalend/llama.utils'
import { oneBool } from '@cy/support/generators'
import { checkCurrentDebt, checkDebt } from '@cy/support/helpers/llamalend/action-info.helpers'
import { setupLlv2BorrowingLiquidity } from '@cy/support/helpers/llamalend/borrow-cap.helpers'
import {
  checkBorrowMoreDetailsLoaded,
  submitBorrowMoreForm,
  touchBorrowMoreForm,
  writeBorrowMoreForm,
} from '@cy/support/helpers/llamalend/borrow-more.helpers'
import {
  checkLeverageCheckbox,
  checkLoanDetailsLoaded,
  CREATE_LOAN_FUND_AMOUNT,
  submitCreateLoanForm,
  writeCreateLoanForm,
} from '@cy/support/helpers/llamalend/create-loan.helpers'
import { getMarketLeverage } from '@cy/support/helpers/llamalend/kinds'
import { LlammalendTestCase, type LlammalendTestCaseProps } from '@cy/support/helpers/llamalend/LlammalendTestCase'
import { getMarketTitle, getMarketType, oneLoanTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { setupLlammalendTestCaseMocks } from '@cy/support/helpers/llamalend/mock-market.helpers'
import {
  checkRepayDetailsLoaded,
  selectRepayToken,
  submitRepayForm,
  touchRepayLoanForm,
  writeRepayLoanForm,
} from '@cy/support/helpers/llamalend/repay-loan.helpers'
import { createVirtualTestnet } from '@cy/support/helpers/tenderly'
import { getRpcUrls } from '@cy/support/helpers/tenderly/vnet'
import { fundErc20, fundEth } from '@cy/support/helpers/tenderly/vnet-fund'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { skipTestsAfterFailure } from '@cy/support/ui'
import { getLib } from '@evm-ui/features/connect-wallet'
import { MarketType } from '@evm-ui/types/market'
import type { Decimal } from '@primitives/decimal.utils'
import { recordValues } from '@primitives/objects.utils'
import { waitFor } from '@primitives/promise.utils'

const testCases = recordValues(MarketType).map(oneLoanTestMarket)
/**
 * Use one API mode because LlamaLend price caches are shared across generated market instances. Mixing API modes
 * lets earlier online markets warm the cache, making later offline assertions order-dependent.
 * */
const HAS_API = oneBool()

/**
 * The lend markets have a memoize() around the userState function that we cannot control from the outside.
 * This leads to the borrow more form detecting maxDebt=0 during the first render. It needs to be recalled once the user state is updated.
 * The proper fix is here: https://github.com/curvefi/curve-llamalend.js/pull/86
 */
const waitUntilLendMarketUpdated = (id: string, expectedDebt: Decimal, marketType: MarketType) => {
  if (marketType !== MarketType.Lend) return // mint markets don't have cache
  cy.then(TIMEOUTS['tenderly.contractRead'], () =>
    waitFor(async () => {
      const state = await getLib('llamaApi')?.getLendMarket(id).userPosition.userState()
      if (state && BigNumber(expectedDebt).isEqualTo(state.debt)) return true
      console.warn(`Lend market ${id} debt not updated to ${expectedDebt} yet (state=${JSON.stringify(state)})`)
    }, TIMEOUTS['tenderly.contractRead']),
  )
}

testCases.forEach(market => {
  const {
    id,
    chainId,
    controller: controllerAddress,
    collateral: { address: tokenAddress },
    borrowed: { address: borrowedAddress, decimals: borrowedDecimals, symbol: borrowedSymbol },
    loan: {
      amounts: { collateral, borrow, borrowMore, repay },
    },
  } = market
  const marketType = getMarketType(market)
  const hasLeverage = !!isLeverageAllowed(chainId, controllerAddress)
  describe(getMarketTitle(market), () => {
    skipTestsAfterFailure()

    const debtAfterBorrowMore = new BigNumber(borrow).plus(borrowMore).toFixed() as Decimal
    const debtAfterRepay = new BigNumber(debtAfterBorrowMore).minus(repay).toFixed() as Decimal

    const privateKey = generatePrivateKey()
    const { address } = privateKeyToAccount(privateKey)
    const getVirtualNetwork = createVirtualTestnet(uuid => ({
      slug: `loan-integration-${uuid}`,
      display_name: `LoanIntegration (${uuid})`,
      chain_id: chainId,
      fork_config: { block_number: 'latest' },
    }))

    /**
     * Leverage disabled in the tests for now because it depends on Odos routes.
     * NOTE: (Odos has been discontinued and is dead)
     * It will soon be migrated to our own router API, so it will be easier to mock.
     */
    const leverageEnabled = hasLeverage && false
    let adminRpcUrl: string

    let onPricesUpdated: ReturnType<typeof cy.stub>

    before(() => {
      const vnet = getVirtualNetwork()
      const { adminRpcUrl: nextAdminRpcUrl, publicRpcUrl } = getRpcUrls(vnet)
      adminRpcUrl = nextAdminRpcUrl
      setupLlv2BorrowingLiquidity({
        adminRpcUrl,
        publicRpcUrl,
        chainId,
        controllerAddress,
        borrowedAddress,
        borrowedDecimals,
      })
    })

    beforeEach(() => {
      onPricesUpdated = cy.stub().as('onPricesUpdated')
      const vnet = getVirtualNetwork()
      adminRpcUrl = getRpcUrls(vnet).adminRpcUrl
      fundEth({ adminRpcUrl, amountWei: CREATE_LOAN_FUND_AMOUNT, recipientAddresses: [address] })
      fundErc20({ adminRpcUrl, amountWei: CREATE_LOAN_FUND_AMOUNT, tokenAddress, recipientAddresses: [address] })
      cy.log(`Funded some eth and collateral to ${address} in vnet ${vnet.slug}`)

      setupLlammalendTestCaseMocks({ hasApi: HAS_API })
    })

    const LoanTestWrapper = ({ tab }: Pick<LlammalendTestCaseProps, 'tab'>) => (
      <LlammalendTestCase
        type="loan"
        tab={tab}
        vnet={getVirtualNetwork()}
        account={privateKey}
        chainId={chainId}
        marketId={id}
        userAddress={address}
        onPricesUpdated={onPricesUpdated}
        marketType={marketType}
      />
    )

    it(`creates the loan`, () => {
      cy.mount(<LoanTestWrapper />)
      writeCreateLoanForm({ collateral, borrow, leverageEnabled, hasLeverage, rpc: 'tenderly' })
      checkLoanDetailsLoaded({ leverageEnabled, hasApi: HAS_API, rpc: 'tenderly' })
      submitCreateLoanForm().then(() => expect(onPricesUpdated).to.be.called)
      waitUntilLendMarketUpdated(id, borrow, marketType)
    })

    it(`borrows more`, () => {
      cy.mount(<LoanTestWrapper tab="borrow-more" />)
      writeBorrowMoreForm({
        debt: borrowMore,
        leverageEnabled,
        hasBorrowMoreLeverage: !!getMarketLeverage(market)?.borrowMore,
      }) // todo: implement add collateral in some markets
      checkBorrowMoreDetailsLoaded({
        expectedCurrentDebt: borrow,
        expectedFutureDebt: debtAfterBorrowMore,
        leverageEnabled,
        borrowedSymbol,
        hasApi: HAS_API,
      })
      submitBorrowMoreForm().then(() => expect(onPricesUpdated).to.be.called)
      touchBorrowMoreForm() // make sure the new debt is shown
      checkCurrentDebt(debtAfterBorrowMore)
      checkLeverageCheckbox({ leverageEnabled, hasLeverage: !!getMarketLeverage(market)?.borrowMore })
    })

    it(`repays the loan`, () => {
      cy.mount(<LoanTestWrapper tab="repay" />)
      selectRepayToken({
        symbol: borrowedSymbol,
        tokenAddress: borrowedAddress,
        hasRepayTokenDropdown: !!getMarketLeverage(market)?.repayFromCollateral,
      })
      writeRepayLoanForm({ amount: repay })
      checkRepayDetailsLoaded({
        debt: { current: debtAfterBorrowMore, future: debtAfterRepay, symbol: borrowedSymbol },
        leverageEnabled,
        hasApi: HAS_API,
      })
      submitRepayForm().then(() => expect(onPricesUpdated).to.be.called)
      touchRepayLoanForm() // make sure the new debt is shown
      checkDebt(
        { current: debtAfterRepay, future: debtAfterRepay, symbol: borrowedSymbol },
        { checkLoanToValue: HAS_API },
      )
    })
  })
})
