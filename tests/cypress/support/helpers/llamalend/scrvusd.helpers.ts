import { createPublicClient, erc20Abi, formatUnits, http, type Address } from 'viem'
import { CRVUSD_DECIMALS } from '@cy/support/helpers/llamalend/supply/supply-setup.helpers'
import { submitAndExpectToast } from '@cy/support/helpers/toast.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { CRVUSD_ADDRESS, SCRVUSD_VAULT_ADDRESS } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { decimalCompare, decimalMinus } from '@ui/lib/decimal'
import { formatToken } from '@ui/lib/tokens'
import { DECIMAL_REGEX, getActionValue, getMetricValue } from './action-info.helpers'
import { type FormScenario, getScenarioTimeout, getWalletTimeout, type SubmitScenario } from './scenario/types'

type ScrvUsdFormType = 'deposit' | 'withdraw'

const getScrvUsdInput = (type: ScrvUsdFormType) =>
  cy.get(`[data-testid="scrvusd-${type}-input"] input[type="text"]`, TIMEOUTS['ui.render'])

export const writeScrvUsdDepositForm = ({ amount }: { amount: Decimal }) => writeScrvUsdInput('deposit', amount)
const writeScrvUsdWithdrawForm = (amount: Decimal) => writeScrvUsdInput('withdraw', amount)

const writeScrvUsdInput = (type: ScrvUsdFormType, amount: Decimal) => {
  getScrvUsdInput(type).clear()
  getScrvUsdInput(type).type(amount)
  getScrvUsdInput(type).blur()
  cy.get(`[data-testid="scrvusd-${type}-action-info-list"]`, TIMEOUTS['ui.render']).should('be.visible')
}

export const writeInvalidThenValidScrvUsdDeposit = ({
  invalidAmount,
  validAmount,
}: {
  invalidAmount: Decimal
  validAmount: Decimal
}) => {
  writeScrvUsdDepositForm({ amount: invalidAmount })
  checkMaxAmountError()
  cy.get('[data-testid="scrvusd-deposit-submit-button"]').should('be.disabled')
  getScrvUsdInput('deposit').clear()
  getScrvUsdInput('deposit').type(validAmount)
  getScrvUsdInput('deposit').blur()
}

export const writeInvalidThenValidScrvUsdWithdraw = ({
  invalidAmount,
  validAmount,
}: {
  invalidAmount: Decimal
  validAmount: Decimal
}) => {
  writeScrvUsdWithdrawForm(invalidAmount)
  checkMaxAmountError()
  cy.get('[data-testid="scrvusd-withdraw-submit-button"]').should('be.disabled')
  getScrvUsdInput('withdraw').clear()
  getScrvUsdInput('withdraw').type(validAmount)
  getScrvUsdInput('withdraw').blur()
}

const checkMaxAmountError = () => cy.contains('Amount exceeds maximum of', TIMEOUTS['ui.render']).should('be.visible')

export const setScrvUsdInfiniteAllowance = ({ approveInfinite }: { approveInfinite: boolean }) => {
  cy.get('[data-testid="scrvusd-infinite-allowance"] input[role="switch"]', TIMEOUTS['ui.render']).should(
    'not.be.checked',
  )
  if (!approveInfinite) return

  cy.get('[data-testid="scrvusd-infinite-allowance"] input[role="switch"]', TIMEOUTS['ui.interaction']).click({
    force: true,
  })
  cy.get('[data-testid="scrvusd-infinite-allowance"] input[role="switch"]', TIMEOUTS['ui.render']).should('be.checked')
}

const readCrvUsdAllowance = ({ publicRpcUrl, userAddress }: { publicRpcUrl: string; userAddress: Address }) =>
  cy.then(TIMEOUTS['tenderly.allowance'], async () => {
    const publicClient = createPublicClient({ transport: http(publicRpcUrl) })
    const allowance = await publicClient.readContract({
      address: CRVUSD_ADDRESS,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [userAddress, SCRVUSD_VAULT_ADDRESS],
    })

    return formatUnits(allowance, CRVUSD_DECIMALS) as Decimal
  })

export const checkScrvUsdDepositAllowance = ({
  approveInfinite,
  publicRpcUrl,
  userAddress,
  depositAmount,
}: {
  approveInfinite: boolean
  publicRpcUrl: string
  userAddress: Address
  depositAmount: Decimal
}) =>
  readCrvUsdAllowance({ publicRpcUrl, userAddress }).should(allowance =>
    expect(decimalCompare(allowance, approveInfinite ? depositAmount : '0')).to.equal(approveInfinite ? 1 : 0),
  )

const checkNoFormErrors = () => {
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  cy.get('body').should('not.contain', 'Amount exceeds maximum of')
}

const checkLoadedActionValue = (scenario: FormScenario, testId: string) =>
  getActionValue(testId, getScenarioTimeout(scenario, 'simulation')).should(value => {
    expect(value).to.be.a('string').and.not.equal('').and.not.equal('-')
    expect(value).not.to.contain('...')
  })

const checkLoadedUsdActionValue = (scenario: FormScenario, testId: string) => {
  checkLoadedActionValue(scenario, testId)
  getActionValue(testId, getScenarioTimeout(scenario, 'simulation')).should('contain', '$')
}

type PositionDetailsState = 'zero' | 'positive'

const checkMetricValue = (testId: string, expected: PositionDetailsState) =>
  getMetricValue(testId, 'tenderly.contractRead').should(value =>
    ({
      zero: () => expect(decimalCompare(value as Decimal, '0')).to.equal(0),
      positive: () => expect(decimalCompare(value as Decimal, '0')).to.equal(1),
    })[expected](),
  )

export const checkScrvUsdPositionDetails = (expected: PositionDetailsState) => {
  checkMetricValue('scrvusd-position-staked', expected)
  checkMetricValue('scrvusd-position-share', expected)
  checkMetricValue('scrvusd-position-projection-30d', expected)
  checkMetricValue('scrvusd-position-projection-1y', expected)
  getMetricValue('scrvusd-position-apy', 'tenderly.contractRead').should('match', DECIMAL_REGEX)
}

export const checkScrvUsdDepositDetailsLoaded = (scenario: FormScenario) => {
  cy.get('[data-testid="scrvusd-deposit-action-info-list"]', TIMEOUTS['ui.render']).should('be.visible')
  getActionValue('scrvusd-deposit-exchange-rate', getScenarioTimeout(scenario, 'simulation'))
    .should('contain', '1 crvUSD =')
    .and('contain', 'scrvUSD')
    .and('not.contain', '...')
  getActionValue('scrvusd-deposit-to-vault', 'ui.render').should('contain', 'scrvUSD').and('not.contain', '...')
  cy.get('[data-testid="scrvusd-infinite-allowance"]', TIMEOUTS['ui.render']).should('be.visible')
  cy.get('[data-testid="scrvusd-infinite-allowance"] input[role="switch"]', TIMEOUTS['ui.render']).should('exist')
  checkLoadedUsdActionValue(scenario, 'scrvusd-deposit-estimated-tx-cost')
  checkNoFormErrors()
}

export const checkScrvUsdWithdrawDetailsLoaded = (scenario: FormScenario) => {
  const category = getScenarioTimeout(scenario, 'simulation')
  cy.get('[data-testid="scrvusd-withdraw-action-info-list"]', TIMEOUTS['ui.render']).should('be.visible')
  checkLoadedActionValue(scenario, 'scrvusd-withdraw-receive')
  getActionValue('scrvusd-withdraw-receive', category, 'right').should('contain', 'crvUSD')
  getActionValue('scrvusd-deposit-exchange-rate', category)
    .should('contain', '1 crvUSD =')
    .and('contain', 'scrvUSD')
    .and('not.contain', '...')
  checkLoadedUsdActionValue(scenario, 'estimated-tx-cost')
  checkNoFormErrors()
}

export const checkScrvUsdActionInfoValues = (
  scenario: FormScenario,
  { type, exchangeRate, received }: { type: ScrvUsdFormType; exchangeRate: Decimal; received: Decimal },
) => {
  const category = getScenarioTimeout(scenario, 'simulation')
  if (type === 'deposit') checkScrvUsdDepositDetailsLoaded(scenario)
  else checkScrvUsdWithdrawDetailsLoaded(scenario)
  getActionValue('scrvusd-deposit-exchange-rate', category).should(
    'equal',
    `1 crvUSD = ${formatNumber(exchangeRate, 'token.amount')} scrvUSD`,
  )
  getActionValue(type === 'deposit' ? 'scrvusd-deposit-to-vault' : 'scrvusd-withdraw-receive', category).should(
    'equal',
    type === 'deposit' ? formatToken(received, 'scrvUSD', 'amount') : formatNumber(received, 'token.amount'),
  )
}

export const checkScrvUsdFormReset = (type: ScrvUsdFormType) => {
  getScrvUsdInput(type).should('have.value', '')
  cy.get(`[data-testid="scrvusd-${type}-submit-button"]`).should('be.disabled')
  cy.get(`[data-testid="scrvusd-${type}-action-info-list"]`).should('not.be.visible')
  if (type === 'deposit')
    cy.get('[data-testid="scrvusd-infinite-allowance"] input[role="switch"]').should('not.be.checked')
  checkNoFormErrors()
}

export const checkScrvUsdSubmitButton = (
  scenario: SubmitScenario,
  { type, buttonText }: { type: ScrvUsdFormType; buttonText: string },
) =>
  cy
    .get(`[data-testid="scrvusd-${type}-submit-button"]`, TIMEOUTS[getWalletTimeout(scenario, 'allowance')])
    .should('have.text', buttonText)
    .and('not.be.disabled')

export const submitScrvUsdDepositForm = (scenario: SubmitScenario) => {
  cy.get('[data-testid="scrvusd-deposit-submit-button"]', TIMEOUTS[getWalletTimeout(scenario, 'allowance')]).should(
    button => expect(button.text()).to.be.oneOf(['Approve & Deposit', 'Deposit']),
  )
  return submitAndExpectToast(
    () => cy.get('[data-testid="scrvusd-deposit-submit-button"]', TIMEOUTS['ui.interaction']).click(),
    { message: 'Deposit successful!', approvalMessage: 'Approved deposit' },
    getWalletTimeout(scenario, 'submit'),
  )
}

export const submitScrvUsdWithdrawForm = (
  scenario: SubmitScenario,
  { buttonText }: { buttonText: 'Withdraw' | 'Redeem' },
) => {
  checkScrvUsdSubmitButton(scenario, { type: 'withdraw', buttonText })
  return submitAndExpectToast(
    () => cy.get('[data-testid="scrvusd-withdraw-submit-button"]', TIMEOUTS['ui.interaction']).click(),
    { message: 'Withdraw successful!' },
    getWalletTimeout(scenario, 'submit'),
  )
}

export const selectMaxScrvUsdWithdraw = () =>
  cy.get('[data-testid="input-chip-100%"]', TIMEOUTS['ui.interaction']).click({ force: true })

export const readScrvUsdWithdrawBalance = (scenario: FormScenario) =>
  cy
    .get(
      '[data-testid="scrvusd-withdraw-input"] [data-testid="balance-value"]',
      TIMEOUTS[getScenarioTimeout(scenario, 'balances')],
    )
    .invoke(TIMEOUTS[getScenarioTimeout(scenario, 'balances')], 'attr', 'data-value')
    .should(balance => expect(balance).to.be.a('string').and.not.equal('')) as Cypress.Chainable<Decimal>

export const checkScrvUsdWithdrawBalanceGreaterThan = (scenario: FormScenario, expectedMinimum: Decimal) =>
  readScrvUsdWithdrawBalance(scenario).should(balance => expect(decimalCompare(balance, expectedMinimum)).to.equal(1))

export const checkScrvUsdWithdrawBalanceLessThan = (scenario: FormScenario, expectedMaximum: Decimal) =>
  readScrvUsdWithdrawBalance(scenario).should(balance => expect(decimalCompare(balance, expectedMaximum)).to.equal(-1))

export const checkScrvUsdWithdrawBalanceDecreasedBy = (
  scenario: FormScenario,
  initialBalance: Decimal,
  withdrawAmount: Decimal,
) =>
  readScrvUsdWithdrawBalance(scenario).should(balance =>
    expect(+balance).to.be.closeTo(+decimalMinus(initialBalance, withdrawAmount), 0.000001),
  )

export const checkScrvUsdWithdrawBalanceZero = (scenario: FormScenario) =>
  readScrvUsdWithdrawBalance(scenario).should(balance => expect(+balance, `Expected ${balance} to be zero`).to.equal(0))
