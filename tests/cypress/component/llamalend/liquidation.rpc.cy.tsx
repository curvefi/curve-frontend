import { DECIMAL_REGEX, DECIMAL_RANGE_REGEX, getActionValue } from '@cy/support/helpers/llamalend/action-info.helpers'
import { setupLlv2BorrowingLiquidity } from '@cy/support/helpers/llamalend/fork/borrow-cap.helpers'
import { setupTenderlySoftLiquidation } from '@cy/support/helpers/llamalend/fork/soft-liq-setup.helpers'
import { submitRepayForm, writeRepayLoanForm } from '@cy/support/helpers/llamalend/forms/repay.helpers'
import {
  submitClosePositionForm,
  submitResetPositionForm,
  writeResetPositionWalletAmount,
} from '@cy/support/helpers/llamalend/forms/soft-liquidation.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import type { TestMarket } from '@cy/support/helpers/llamalend/markets.constants'
import { setupRpcScenario } from '@cy/support/helpers/llamalend/scenario/rpc'
import { assertPositionClosed } from '@cy/support/helpers/llamalend/scenario/rpc/assert/close'
import { resetLlamaTestContext } from '@cy/support/helpers/llamalend/test-context.helpers'
import { getRpcUrls } from '@cy/support/helpers/tenderly/vnet'
import { createVirtualNetworkSnapshot, type VnetSnapshot } from '@cy/support/helpers/tenderly/vnet-snapshot'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { skipTestsAfterFailure } from '@cy/support/ui'
import { Chain } from '@primitives/network.utils'
import { SLIPPAGE } from '@ui/features/forms/slippage/slippage.utils'

const WSTETH_USDC_MARKET: TestMarket = {
  id: 'one-way-market-v2-2',
  chainId: Chain.Optimism, // Atm llv2 is only deployed on optimism
  kind: 'LendV2',
  controller: '0xb5EC7A3D591877A66BE4f3eafdC4205E98A1BCAA',
  collateral: { symbol: 'wstETH', address: '0x1F32b1c2345538c0c6f582fCB022739c4A194Ebb', decimals: 18 },
  borrowed: { symbol: 'USDC', address: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', decimals: 6 },
}
const AMM_ADDRESS = '0x1C6056540690BAE459a6DC6EFaDDA148Fe43C9dc'

const BORROW = '800' as const
const IMPROVE_HEALTH_AMOUNT = '200' as const
const RESET_WALLET_AMOUNT = '25' as const

/** Skipping this for the moment as it's a very expensive test that blows up our Tenderly quota. Need to find a cheaper way. The test itself is fine. */
describe.skip('Manage liquidation', () => {
  skipTestsAfterFailure()

  const { chainId, controller, collateral, borrowed } = WSTETH_USDC_MARKET
  const scenario = setupRpcScenario({
    name: 'wsteth-usdc-soft-liq',
    market: () => WSTETH_USDC_MARKET,
    chainId,
    forkBlock: '153784690',
    hasApi: true,
  })
  let snapshot: VnetSnapshot

  before(() => {
    const { vnet, userAddress } = scenario
    const { adminRpcUrl, publicRpcUrl } = getRpcUrls(vnet)

    setupLlv2BorrowingLiquidity({
      adminRpcUrl,
      publicRpcUrl,
      chainId,
      controllerAddress: controller,
      borrowedAddress: borrowed.address,
      borrowedDecimals: borrowed.decimals,
      borrowedLiquidity: '50000',
      borrowCap: '100000',
    })

    setupTenderlySoftLiquidation({
      vnet,
      userAddress,
      collateral: '1',
      borrow: BORROW,
      range: 50n,
      collateralFundingMultiplier: 2n,
      controllerAddress: controller,
      ammAddress: AMM_ADDRESS,
      collateralAddress: collateral.address,
      collateralDecimals: collateral.decimals,
      borrowedAddress: borrowed.address,
      borrowedDecimals: borrowed.decimals,
    })

    snapshot = createVirtualNetworkSnapshot({ vnet })
    snapshot.capture()
  })

  beforeEach(() => {
    resetLlamaTestContext()
    snapshot.revert()
  })

  it('resets the position', () => {
    cy.mount(<LlamalendFormTest scenario={scenario} form="reset" />)

    getActionValue('borrow-price-range', 'tenderly.simulation', 'previous').should('match', DECIMAL_RANGE_REGEX)
    getActionValue('borrow-price-range', 'tenderly.simulation').should('match', DECIMAL_RANGE_REGEX)
    getActionValue('borrow-debt', 'tenderly.simulation', 'previous').should('match', DECIMAL_REGEX)
    getActionValue('borrow-debt', 'tenderly.simulation').should('match', DECIMAL_REGEX)
    cy.get('[data-testid="loan-form-errors"]').should('not.exist')
    writeResetPositionWalletAmount({ amount: RESET_WALLET_AMOUNT })
    submitResetPositionForm(scenario, { message: 'Position reset!' })
  })

  it('improves health', () => {
    cy.mount(<LlamalendFormTest scenario={scenario} form="improve-health" />)
    writeRepayLoanForm(scenario, { amount: IMPROVE_HEALTH_AMOUNT })
    getActionValue('borrow-price-range', 'tenderly.simulation', 'previous').should('match', DECIMAL_RANGE_REGEX)
    getActionValue('borrow-price-range', 'tenderly.simulation').should('match', DECIMAL_RANGE_REGEX)
    cy.get('[data-testid="loan-form-errors"]').should('not.exist')
    cy.get('[data-testid="repay-submit-button"]', TIMEOUTS['tenderly.simulation']).should('not.be.disabled')
    submitRepayForm(scenario)
  })

  it('closes the position', () => {
    cy.mount(<LlamalendFormTest scenario={scenario} form="close" />)
    getActionValue('borrow-debt', 'tenderly.simulation', 'previous').should('match', DECIMAL_REGEX)
    getActionValue('borrow-debt', 'tenderly.simulation').should('equal', '0')
    getActionValue('borrow-slippage', 'ui.render').should('equal', `${Number(SLIPPAGE.leverage.default).toFixed(2)}%`)
    cy.get('[data-testid="loan-form-errors"]').should('not.exist')
    cy.get('[data-testid="close-position-submit-button"]', TIMEOUTS['tenderly.simulation']).should('not.be.disabled')
    submitClosePositionForm(scenario)
    assertPositionClosed(scenario)
  })
})
