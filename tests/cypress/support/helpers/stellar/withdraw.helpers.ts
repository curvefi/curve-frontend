import type { StellarContract } from '@/stellar/features/connect-wallet/address'
import { fetchPoolReserves } from '@/stellar/queries/pool/pool-reserves.query'
import { getActionDecimal, getActionValue } from '@cy/support/helpers/llamalend/action-info.helpers'
import { mountTestnetPoolPage } from '@cy/support/helpers/stellar/mount-pool-page'
import { fetchPoolState, poolInput, type PoolState, TEST_NETWORK } from '@cy/support/helpers/stellar/pool.helpers'
import type { TestnetConfig } from '@cy/support/helpers/stellar/stellar-testnet.config'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { decimalMax, decimalMinus } from '@ui/lib/decimal'

export const fetchWithdrawState = async (pool: StellarContract, config: TestnetConfig) => {
  const state = await fetchPoolState(pool, config)
  const decimals = state.coins.map(({ decimals }) => decimals)
  return { ...state, reserves: await fetchPoolReserves({ network: TEST_NETWORK, pool, decimals }, { staleTime: 0 }) }
}

export type WithdrawState = Awaited<ReturnType<typeof fetchWithdrawState>>

// These pools have one LP holder. Only the contract seed lock is outside their wallet.
const remainingSupply = ({ config }: PoolState) => decimalMax('0.1', config.seedLock)!
export const remainingWalletLp = (state: PoolState) => decimalMinus(remainingSupply(state), state.config.seedLock)

export const withdrawLpInput = () => cy.get('[data-testid="pool-withdraw-lp-input"]', TIMEOUTS['ui.render'])
export const withdrawSubmit = () => cy.get('[data-testid="pool-withdraw-submit"]', TIMEOUTS['ui.render'])
export const writeWithdrawLp = (amount: Decimal) => {
  withdrawLpInput().find('input', TIMEOUTS['stellar.read']).clear(TIMEOUTS['stellar.read'])
  withdrawLpInput().find('input').type(amount)
  withdrawLpInput().find('input').blur()
}

type WithdrawDetail = 'current-lp' | 'projected-lp'

const getWithdrawDetail = (detail: WithdrawDetail) =>
  getActionValue(
    'pool-withdraw-current-lp',
    detail === 'current-lp' ? 'stellar.read' : 'stellar.simulation',
    detail === 'current-lp' ? 'previous' : 'value',
  )

export const checkWithdrawDetail = (detail: WithdrawDetail, amount: Decimal) =>
  getWithdrawDetail(detail).should('equal', formatNumber(amount, 'token.balance'))

export const checkWithdrawBalances = ({ coins, lp }: WithdrawState) => {
  checkWithdrawDetail('current-lp', lp.balance)
  withdrawLpInput().find('[data-testid="balance-value"]').should('have.attr', 'data-value', lp.balance)
  coins.forEach(({ address }) => {
    poolInput(address).find('[data-testid="balance-value"]').should('not.exist')
  })
}

export const selectWithdrawMax = (state: PoolState, coin: PoolState['coins'][number]) => {
  cy.get('[data-testid="withdraw-token-select"]').click()
  cy.get(`[data-testid="token-option-${coin.address.toLowerCase()}"]`).click()
  poolInput(coin.address).find('[data-testid="input-chip-Max"]', TIMEOUTS['stellar.simulation']).click()
  checkWithdrawDetail('current-lp', state.lp.balance)
  checkWithdrawDetail('projected-lp', remainingWalletLp(state))
}

export const checkPartialWithdrawQuote = ({ lp }: PoolState, lpBudget: Decimal) => {
  getWithdrawDetail('projected-lp').should(value => {
    expect(Number(value))
      .to.be.at.least(+lp.balance - +lpBudget)
      .and.lessThan(+lp.balance)
  })
}

const submitWithdrawForm = () => {
  withdrawSubmit().click()
  cy.get('[data-testid^="pool-token-input-"] input:visible', TIMEOUTS['stellar.confirmation']).should(inputs => {
    inputs.each((_, input) => {
      expect(input).to.have.value('')
    })
  })
  withdrawSubmit().should('be.disabled')
}

const checkWithdrawResult = (projectedLp: string) => getWithdrawDetail('current-lp').should('equal', projectedLp)

/** Capture the UI preview, submit, and verify the remaining LP balance. */
export const submitWithdrawAndCheck = (state: PoolState) => {
  withdrawSubmit().should('be.enabled')
  return getWithdrawDetail('projected-lp')
    .should(value => expect(Number(value)).to.be.within(0, +state.lp.balance))
    .then(projected => {
      submitWithdrawForm()
      checkWithdrawResult(projected!)
    })
}

export const readWithdrawVirtualPrice = ({ lp }: PoolState) => {
  mountTestnetPoolPage({ pool: lp.address, account: lp.account })
  cy.get('[data-testid="pool-advanced-details"] [data-testid="view-more"]', TIMEOUTS['stellar.read']).click()
  return getActionDecimal('pool-virtual-price', 'stellar.read')
}

export const checkLastExit = (state: PoolState, mode: 'balanced' | 'one-coin') => {
  cy.get<Decimal>('@virtualPrice').then(before =>
    readWithdrawVirtualPrice(state).then(after => {
      const floor = +remainingSupply(state)
      expect(+before).to.be.greaterThan(0)
      const rounding = state.coins.reduce((sum, { decimals }) => sum + 10 ** -decimals, 0) / floor + 1e-8
      // The fixture's maximum off-peg fee is 2 × 0.3% of the withdrawn value.
      const fees = mode === 'one-coin' ? (+before * 0.006 * (+state.supply - floor)) / floor : 0
      expect(+after, 'virtual price after Max').to.be.within(+before - rounding, +before + rounding + fees)
    }),
  )
  cy.get('[data-testid="tab-withdraw"]').click()
  cy.get('[data-testid="tab-withdraw-advanced"]').click()
  withdrawLpInput().find('[data-testid="balance-value"]').should('have.attr', 'data-value', remainingWalletLp(state))
}
