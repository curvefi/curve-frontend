import { BigNumber } from 'bignumber.js'
import { prepareClaimRewards } from '@cy/support/helpers/llamalend/fork/supply-claim-setup.helpers'
import { pickSupplyTestMarket, SUPPLY_TEST_CHAIN_ID } from '@cy/support/helpers/llamalend/fork/supply-markets.helpers'
import { fundUserWithCrvUsd } from '@cy/support/helpers/llamalend/fork/supply-setup.helpers'
import { claimSupplyRewards } from '@cy/support/helpers/llamalend/forms/supply/claim.helpers'
import {
  checkDepositDetailsLoaded,
  submitDepositForm,
  writeDepositForm,
} from '@cy/support/helpers/llamalend/forms/supply/deposit.helpers'
import { checkStakeDetailsLoaded, submitStakeForm } from '@cy/support/helpers/llamalend/forms/supply/stake.helpers'
import { selectMaxSupplyInput } from '@cy/support/helpers/llamalend/forms/supply/supply.helpers'
import {
  checkUnstakeDetailsLoaded,
  submitUnstakeForm,
} from '@cy/support/helpers/llamalend/forms/supply/unstake.helpers'
import {
  checkWithdrawDetailsLoaded,
  submitWithdrawForm,
  writeWithdrawForm,
} from '@cy/support/helpers/llamalend/forms/supply/withdraw.helpers'
import { LlamalendFormTest } from '@cy/support/helpers/llamalend/LlamalendFormTest'
import type { SupplyTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { setupRpcScenario } from '@cy/support/helpers/llamalend/scenario/rpc'
import { assertStaked, assertSupplied } from '@cy/support/helpers/llamalend/scenario/rpc/assert/supply'
import { advanceVirtualNetworkClock } from '@cy/support/helpers/tenderly/vnet-time'
import { skipTestsAfterFailure } from '@cy/support/ui'
import type { Decimal } from '@primitives/decimal.utils'

describe('Lend Market Supply', () => {
  skipTestsAfterFailure()

  let market: SupplyTestMarket // picked once the fork exists
  let supplyApr: number
  const scenario = setupRpcScenario({ name: 'supply-integration', market: () => market, chainId: SUPPLY_TEST_CHAIN_ID })
  const suppliedAfterDeposit = () => market.supply.amounts.deposit
  const suppliedAfterPartialWithdraw = () =>
    new BigNumber(market.supply.amounts.deposit).minus(market.supply.amounts.partialWithdraw).toFixed() as Decimal

  before(() => {
    pickSupplyTestMarket(scenario.vnet).then(picked => {
      ;({ market, supplyApr } = picked)
      cy.task('log', `Supply test market: ${market.id}`)
    })
    fundUserWithCrvUsd({ vnet: scenario.vnet, userAddress: scenario.userAddress, crvUsdAmount: '1000', ethAmount: '1' })
  })

  it('deposits into the vault', () => {
    cy.mount(<LlamalendFormTest scenario={scenario} form="deposit" />)
    writeDepositForm({ amount: market.supply.amounts.deposit })
    checkDepositDetailsLoaded(scenario, { suppliedAssets: market.supply.amounts.deposit, prevSuppliedAssets: '0' })
    submitDepositForm(scenario)
    assertSupplied(scenario, { form: 'deposit', supplied: suppliedAfterDeposit() })
  })

  it('partially withdraws from the vault', () => {
    cy.mount(<LlamalendFormTest scenario={scenario} form="withdraw" />)
    writeWithdrawForm({ amount: market.supply.amounts.partialWithdraw })
    checkWithdrawDetailsLoaded(scenario, {
      suppliedAssets: suppliedAfterPartialWithdraw(),
      prevSuppliedAssets: suppliedAfterDeposit(),
    })
    submitWithdrawForm(scenario)
    assertSupplied(scenario, { form: 'withdraw', supplied: suppliedAfterPartialWithdraw() })
  })

  it('redeems the remaining vault balance', () => {
    cy.mount(<LlamalendFormTest scenario={scenario} form="withdraw" />)
    selectMaxSupplyInput(scenario, { type: 'withdraw' })
    checkWithdrawDetailsLoaded(scenario, {
      suppliedAssets: '0',
      prevSuppliedAssets: suppliedAfterPartialWithdraw(),
      expectedButtonText: 'Withdraw All',
    })
    submitWithdrawForm(scenario)
    assertSupplied(scenario, { form: 'withdraw', supplied: '0' })
  })

  it('deposits into the vault again', () => {
    cy.mount(<LlamalendFormTest scenario={scenario} form="deposit" />)
    writeDepositForm({ amount: market.supply.amounts.deposit })
    checkDepositDetailsLoaded(scenario, { suppliedAssets: market.supply.amounts.deposit, prevSuppliedAssets: '0' })
    submitDepositForm(scenario)
    assertSupplied(scenario, { form: 'deposit', supplied: suppliedAfterDeposit() })
  })

  it('stakes into the gauge', () => {
    cy.mount(<LlamalendFormTest scenario={scenario} form="stake" />)
    selectMaxSupplyInput(scenario, { type: 'stake' })
    checkStakeDetailsLoaded(scenario, {
      prevVaultShares: '0',
      suppliedAssets: suppliedAfterDeposit(),
      prevSuppliedAssets: '0',
      expectedButtonText: 'Approve & Stake',
    })
    submitStakeForm(scenario)
    assertStaked(scenario, { form: 'stake', supplied: suppliedAfterDeposit() })
  })

  it('claims rewards', () => {
    const { gaugeAddress } = market.supply
    prepareClaimRewards(scenario, { gaugeAddress })
    cy.mount(<LlamalendFormTest scenario={scenario} form="supply-claim" />)
    claimSupplyRewards(scenario, { gaugeAddress })
  })

  it('unstakes from the gauge', () => {
    // Advance past the gauge checkpoint so gas estimation includes the checkpoint work required
    advanceVirtualNetworkClock({ vnet: scenario.vnet, seconds: 12 }) // todo: remove after llamalend.js fixes gas estimation
    cy.mount(<LlamalendFormTest scenario={scenario} form="unstake" />)
    selectMaxSupplyInput(scenario, { type: 'unstake' })
    checkUnstakeDetailsLoaded(scenario, { prevSuppliedAssets: suppliedAfterDeposit(), supplyApr })
    submitUnstakeForm(scenario)
    assertStaked(scenario, { form: 'unstake', supplied: '0' })
  })
})
