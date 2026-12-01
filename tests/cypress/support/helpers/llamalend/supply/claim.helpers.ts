import { type Address, createPublicClient, encodeFunctionData, http, parseAbi } from 'viem'
import { getRpcUrls } from '@cy/support/helpers/tenderly/vnet'
import type { CreateVirtualTestnetResponse } from '@cy/support/helpers/tenderly/vnet-create'
import { advanceVirtualNetworkClock } from '@cy/support/helpers/tenderly/vnet-time'
import { TIMEOUTS, getTimeoutCategory } from '@cy/support/timeout-categories'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { loadTenderlyAccount } from '../../tenderly/account'
import { sendVnetTransaction } from '../../tenderly/vnet-tx'
import { checkEstimatedTxCost as checkEstimatedTxCostValue, getActionInfo } from '../action-info.helpers'
import { REWARD_ACCRUAL_SECONDS, submitSupplyForm, SupplyActionType } from './supply.helpers'

const CLAIMABLE_AMOUNT_REGEX = /(\d[\d,]*(?:\.\d+)?)/
type ClaimRewardType = 'crv' | 'other'
const GAUGE_ABI = parseAbi([
  'function deposit(uint256 _value)',
  'function withdraw(uint256 _value)',
  'function user_checkpoint(address _addr) returns (bool)',
  'function manager() view returns (address)',
  'function add_reward(address _reward_token, address _distributor)',
  'function deposit_reward_token(address _reward_token, uint256 _amount, uint256 _epoch)',
  'function reward_count() view returns (uint256)',
  'function reward_tokens(uint256 _index) view returns (address)',
  'function claimable_reward(address _user, address _reward_token) view returns (uint256)',
])

const submitClaimForm = (type: SupplyActionType, isMocked = false) =>
  submitSupplyForm({ form: type, message: 'Claimed rewards!', isMocked })

const getClaimSubmitButton = (type: ClaimRewardType, isMocked = false) =>
  cy.get(
    `[data-testid="supply-claim-${type}-rewards-submit-button"]`,
    TIMEOUTS[getTimeoutCategory('tenderly', 'contractRead', isMocked)],
  )

export const submitClaimAndSettle = (
  type: ClaimRewardType,
  { waitForEmptyState = false, isMocked = false }: { waitForEmptyState?: boolean; isMocked?: boolean } = {},
) => {
  const rewardTypeId: SupplyActionType = `claim-${type}-rewards`
  return submitClaimForm(rewardTypeId, isMocked).then(() => {
    if (waitForEmptyState) {
      getClaimSubmitButton(type, isMocked).should('be.disabled')
      touchClaimForm(rewardTypeId, isMocked)
    }
  })
}

const checkpointTenderlySupplyRewards = (
  {
    vnet,
    userAddress,
    gaugeAddress,
  }: { vnet: CreateVirtualTestnetResponse; userAddress: Address; gaugeAddress: Address }, // Some gauges expose freshly accrued rewards only after a user checkpoint updates internal reward accounting for that address.
) =>
  loadTenderlyAccount().then(TIMEOUTS['tenderly.submit'], async tenderlyAccount => {
    await sendVnetTransaction({
      tenderly: { ...tenderlyAccount, vnetId: vnet.id },
      tx: {
        from: userAddress,
        to: gaugeAddress,
        data: encodeFunctionData({ abi: GAUGE_ABI, functionName: 'user_checkpoint', args: [userAddress] }),
      },
    })
  })

export const prepareClaimRewards = ({
  vnet,
  userAddress,
  gaugeAddress,
  rewardAccrualSeconds = REWARD_ACCRUAL_SECONDS,
}: {
  vnet: CreateVirtualTestnetResponse
  userAddress: Address
  gaugeAddress: Address
  rewardAccrualSeconds?: number
}) => {
  // Time travel to accrue rewards for the staked position.
  advanceVirtualNetworkClock({ vnet, seconds: rewardAccrualSeconds })
  // Trigger gauge accounting refresh
  return checkpointTenderlySupplyRewards({ vnet, userAddress, gaugeAddress })
}

/**
 * The claim tab has no editable inputs, so "touching" it means waiting for the
 * post-claim refetch to settle into the empty state.
 */
const touchClaimForm = (type: string, isMocked = false) => {
  cy.get(
    `[data-testid="supply-${type}-submit-button"]`,
    TIMEOUTS[getTimeoutCategory('tenderly', 'contractRead', isMocked)],
  ).should('be.disabled')
}

/** Validates the structural state of the claim tab - button state, error presence, and empty state visibility. */
export function validateClaimTabState({
  crvButtonDisabled = true,
  otherRewardsButtonDisabled = true,
  noRewards = crvButtonDisabled && otherRewardsButtonDisabled,
  isMocked = false,
}: {
  crvButtonDisabled?: boolean
  otherRewardsButtonDisabled?: boolean
  noRewards?: boolean
  isMocked?: boolean
} = {}) {
  getClaimSubmitButton('crv', isMocked).should(crvButtonDisabled ? 'be.disabled' : 'not.be.disabled')
  getClaimSubmitButton('other', isMocked).should(otherRewardsButtonDisabled ? 'be.disabled' : 'not.be.disabled')
  cy.get('[data-testid="loan-form-errors"]').should('not.exist')
  cy.get(
    '[data-testid="supply-claim-empty-state"]',
    TIMEOUTS[getTimeoutCategory('tenderly', 'contractRead', isMocked)],
  ).should(noRewards ? 'be.visible' : 'not.exist')
}

/**
 * Validates that claim details are structurally loaded and valid.
 * Focuses on structural completeness: data exists, amounts are valid numbers, notional values are present, and action info
 * is loaded.
 */
export function checkClaimDetailsLoaded({
  hasCrvRewards = true,
  hasOtherRewards = true,
  expectedSymbols,
  checkEstimatedTxCost = hasCrvRewards || hasOtherRewards,
  hasApi = true,
  isMocked = false,
}: {
  hasCrvRewards?: boolean
  hasOtherRewards?: boolean
  expectedSymbols?: string[]
  checkEstimatedTxCost?: boolean
  hasApi?: boolean
  isMocked?: boolean
} = {}) {
  if (!hasCrvRewards && !hasOtherRewards) {
    return cy.get('[data-testid="claim-action-info-list"]').should('not.be.visible')
  }

  // The table's test ID is absent while either reward query is loading.
  cy.get(
    '[data-testid="data-table"] [data-testid="data-table-cell-token"]',
    TIMEOUTS[getTimeoutCategory('tenderly', 'contractRead', isMocked)],
  ).should('have.length.at.least', 1)
  cy.get('[data-testid="claim-action-info-list"]').should('be.visible')

  if (checkEstimatedTxCost) {
    if (hasCrvRewards) {
      checkEstimatedTxCostValue({
        hasValue: hasApi,
        name: 'claim-crv-rewards-estimated-tx-cost',
        category: getTimeoutCategory('tenderly', 'simulation', isMocked),
      })
    } else {
      checkEstimatedTxCostValue({
        hasValue: false,
        name: 'claim-crv-rewards-estimated-tx-cost',
        category: getTimeoutCategory('tenderly', 'simulation', isMocked),
      })
      getActionInfo('claim-crv-rewards-estimated-tx-cost', 'ui.render').should('have.text', '-')
    }

    if (hasOtherRewards) {
      checkEstimatedTxCostValue({
        hasValue: hasApi,
        name: 'claim-other-rewards-estimated-tx-cost',
        category: getTimeoutCategory('tenderly', 'simulation', isMocked),
      })
    } else {
      checkEstimatedTxCostValue({
        hasValue: false,
        name: 'claim-other-rewards-estimated-tx-cost',
        category: getTimeoutCategory('tenderly', 'simulation', isMocked),
      })
      getActionInfo('claim-other-rewards-estimated-tx-cost', 'ui.render').should('have.text', '-')
    }
  }

  cy.get('[data-testid="data-table-cell-token"]').each($row => {
    const [, match] = CLAIMABLE_AMOUNT_REGEX.exec($row.text().replaceAll(',', '')) ?? []
    expect(match).to.not.equal(undefined)
    expect(Number(match)).to.be.greaterThan(0)
  })
  cy.get('[data-testid="data-table-cell-notional"]').should('have.length.at.least', 1)

  if (expectedSymbols && expectedSymbols.length > 1) {
    cy.get('[data-testid="rewards-value"]').should('be.visible')
  }

  expectedSymbols?.forEach(symbol => {
    cy.get('[data-testid="data-table-cell-token"]').contains(symbol)
  })
}

/**
 * Validates exact data values in the claim rewards table.
 * Performs precise matching of amounts, symbols, and notional values.
 */
export function checkClaimTableState({
  rows,
  totalNotional,
}: {
  rows: { amount: string; symbol: string; notional?: number }[]
  totalNotional?: number
}) {
  if (!rows.length) return

  cy.get('[data-testid="data-table-cell-token"]').should('have.length', rows.length)
  cy.get('[data-testid="data-table-cell-notional"]').should('have.length', rows.length)

  rows.forEach(({ amount, symbol, notional }, index) => {
    cy.get('[data-testid="data-table-cell-token"]')
      .eq(index)
      .within(() => {
        cy.contains(formatNumber(amount as Decimal, { abbreviate: false })).should('be.visible')
        cy.contains(symbol).should('be.visible')
      })

    cy.get('[data-testid="data-table-cell-notional"]')
      .eq(index)
      .contains(notional == null ? '-' : formatNumber(notional, 'usd.notional'))
  })

  if (rows.length > 1 && totalNotional != null) {
    cy.get('[data-testid="rewards-value"]').should('be.visible')
    cy.contains(formatNumber(totalNotional, 'usd.notional')).should('be.visible')
  }
}

/** Some gauges also pay external rewards on top of CRV */
const hasClaimableOtherRewards = ({
  vnet,
  userAddress,
  gaugeAddress,
}: {
  vnet: CreateVirtualTestnetResponse
  userAddress: Address
  gaugeAddress: Address
}) =>
  cy.then(TIMEOUTS['tenderly.contractRead'], async () => {
    const client = createPublicClient({ transport: http(getRpcUrls(vnet).publicRpcUrl) })
    const count = await client.readContract({ address: gaugeAddress, abi: GAUGE_ABI, functionName: 'reward_count' })
    const amounts = await Promise.all(
      Cypress._.range(Number(count)).map(async index =>
        client.readContract({
          address: gaugeAddress,
          abi: GAUGE_ABI,
          functionName: 'claimable_reward',
          args: [
            userAddress,
            await client.readContract({
              address: gaugeAddress,
              abi: GAUGE_ABI,
              functionName: 'reward_tokens',
              args: [BigInt(index)],
            }),
          ],
        }),
      ),
    )
    return amounts.some(amount => amount > 0n)
  })

/** Claims the CRV rewards, and the external rewards if any */
export const claimSupplyRewards = ({
  vnet,
  userAddress,
  gaugeAddress,
  hasApi,
}: {
  vnet: CreateVirtualTestnetResponse
  userAddress: Address
  gaugeAddress: Address
  hasApi: boolean
}) =>
  hasClaimableOtherRewards({ vnet, userAddress, gaugeAddress }).then(hasOtherRewards => {
    checkClaimDetailsLoaded({ hasOtherRewards, hasApi })
    submitClaimAndSettle('crv', { waitForEmptyState: true })
    if (hasOtherRewards) {
      // each claim mines a block, so a few seconds of CRV may be claimable again and the tab can't settle empty
      submitClaimAndSettle('other', { waitForEmptyState: true })
    } else {
      validateClaimTabState()
    }
  })
