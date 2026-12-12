import { BigNumber } from 'bignumber.js'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { oneBool } from '@cy/support/generators'
import { LlammalendTestCase, type LlammalendTestCaseProps } from '@cy/support/helpers/llamalend/LlammalendTestCase'
import type { SupplyTestMarket } from '@cy/support/helpers/llamalend/markets.utils'
import { setupLlammalendTestCaseMocks } from '@cy/support/helpers/llamalend/mock-market.helpers'
import { claimSupplyRewards, prepareClaimRewards } from '@cy/support/helpers/llamalend/supply/claim.helpers'
import {
  checkDepositDetailsLoaded,
  submitDepositForm,
  touchDepositForm,
  writeDepositForm,
} from '@cy/support/helpers/llamalend/supply/deposit.helpers'
import {
  checkStakeDetailsLoaded,
  submitStakeForm,
  touchStakeForm,
} from '@cy/support/helpers/llamalend/supply/stake.helpers'
import { pickSupplyTestMarket, SUPPLY_TEST_CHAIN_ID } from '@cy/support/helpers/llamalend/supply/supply-markets.helpers'
import { fundUserWithCrvUsd } from '@cy/support/helpers/llamalend/supply/supply-setup.helpers'
import {
  checkCurrentStakedAmount,
  checkCurrentSuppliedAmount,
  selectMaxSupplyInput,
} from '@cy/support/helpers/llamalend/supply/supply.helpers'
import {
  checkUnstakeDetailsLoaded,
  submitUnstakeForm,
  touchUnstakeForm,
} from '@cy/support/helpers/llamalend/supply/unstake.helpers'
import {
  checkWithdrawDetailsLoaded,
  submitWithdrawForm,
  touchWithdrawForm,
  writeWithdrawForm,
} from '@cy/support/helpers/llamalend/supply/withdraw.helpers'
import { createVirtualTestnet } from '@cy/support/helpers/tenderly'
import { advanceVirtualNetworkClock } from '@cy/support/helpers/tenderly/vnet-time'
import { skipTestsAfterFailure } from '@cy/support/ui'
import { MarketType } from '@evm-ui/types/market'
import type { Decimal } from '@primitives/decimal.utils'

describe('Lend Market Supply', () => {
  skipTestsAfterFailure()

  const hasApi = oneBool() // tests must work with or without api access
  const privateKey = generatePrivateKey()
  const { address } = privateKeyToAccount(privateKey)
  const getVirtualNetwork = createVirtualTestnet(uuid => ({
    slug: `supply-integration-${uuid}`,
    display_name: `SupplyIntegration (${uuid})`,
    chain_id: SUPPLY_TEST_CHAIN_ID,
    fork_config: { block_number: 'latest' },
  }))

  let market: SupplyTestMarket // picked once the fork exists
  let supplyApr: number
  const suppliedAfterDeposit = () => market.supply.amounts.deposit
  const suppliedAfterPartialWithdraw = () =>
    new BigNumber(market.supply.amounts.deposit).minus(market.supply.amounts.partialWithdraw).toFixed() as Decimal
  const SupplyTestWrapper = ({ tab }: Pick<LlammalendTestCaseProps, 'tab'>) => (
    <LlammalendTestCase
      type="supply"
      tab={tab}
      vnet={getVirtualNetwork()}
      account={privateKey}
      chainId={SUPPLY_TEST_CHAIN_ID}
      marketId={market.id}
      userAddress={address}
      marketType={MarketType.Lend}
    />
  )

  before(() => {
    pickSupplyTestMarket(getVirtualNetwork()).then(picked => {
      ;({ market, supplyApr } = picked)
      cy.task('log', `Supply test market: ${market.id}`)
    })
    fundUserWithCrvUsd({ vnet: getVirtualNetwork(), userAddress: address, crvUsdAmount: '1000', ethAmount: '1' })
  })

  beforeEach(() => {
    setupLlammalendTestCaseMocks({ hasApi })
  })

  it('deposits into the vault', () => {
    cy.mount(<SupplyTestWrapper tab="deposit" />)
    writeDepositForm({ amount: market.supply.amounts.deposit })
    checkDepositDetailsLoaded({ suppliedAssets: market.supply.amounts.deposit, prevSuppliedAssets: '0', hasApi })
    submitDepositForm({})
    touchDepositForm()
    checkCurrentSuppliedAmount(suppliedAfterDeposit())
  })

  it('partially withdraws from the vault', () => {
    cy.mount(<SupplyTestWrapper tab="withdraw" />)
    writeWithdrawForm({ amount: market.supply.amounts.partialWithdraw })
    checkWithdrawDetailsLoaded({
      suppliedAssets: suppliedAfterPartialWithdraw(),
      prevSuppliedAssets: suppliedAfterDeposit(),
      hasApi,
    })
    submitWithdrawForm()
    touchWithdrawForm()
    checkCurrentSuppliedAmount(suppliedAfterPartialWithdraw())
  })

  it('redeems the remaining vault balance', () => {
    cy.mount(<SupplyTestWrapper tab="withdraw" />)
    selectMaxSupplyInput({ type: 'withdraw' })
    checkWithdrawDetailsLoaded({
      suppliedAssets: '0',
      prevSuppliedAssets: suppliedAfterPartialWithdraw(),
      expectedButtonText: 'Withdraw All',
      hasApi,
    })
    submitWithdrawForm()
    touchWithdrawForm()
    checkCurrentSuppliedAmount('0')
  })

  it('deposits into the vault again', () => {
    cy.mount(<SupplyTestWrapper tab="deposit" />)
    writeDepositForm({ amount: market.supply.amounts.deposit })
    checkDepositDetailsLoaded({ suppliedAssets: market.supply.amounts.deposit, prevSuppliedAssets: '0', hasApi })
    submitDepositForm({})
    touchDepositForm()
    checkCurrentSuppliedAmount(suppliedAfterDeposit())
  })

  it('stakes into the gauge', () => {
    cy.mount(<SupplyTestWrapper tab="stake" />)
    selectMaxSupplyInput({ type: 'stake' })
    checkStakeDetailsLoaded({
      prevVaultShares: '0',
      suppliedAssets: suppliedAfterDeposit(),
      prevSuppliedAssets: '0',
      expectedButtonText: 'Approve & Stake',
      hasApi,
    })
    submitStakeForm()
    touchStakeForm()
    checkCurrentStakedAmount({ expectedAmountSupplied: suppliedAfterDeposit() })
  })

  it('claims rewards', () => {
    const { gaugeAddress } = market.supply
    prepareClaimRewards({ vnet: getVirtualNetwork(), userAddress: address, gaugeAddress })
    cy.mount(<SupplyTestWrapper tab="claim" />)
    claimSupplyRewards({ vnet: getVirtualNetwork(), userAddress: address, gaugeAddress, hasApi })
  })

  it('unstakes from the gauge', () => {
    // Advance past the gauge checkpoint so gas estimation includes the checkpoint work required
    advanceVirtualNetworkClock({ vnet: getVirtualNetwork(), seconds: 12 }) // todo: remove after llamalend.js fixes gas estimation
    cy.mount(<SupplyTestWrapper tab="unstake" />)
    selectMaxSupplyInput({ type: 'unstake' })
    checkUnstakeDetailsLoaded({ prevSuppliedAssets: suppliedAfterDeposit(), supplyApr, hasApi })
    submitUnstakeForm()
    touchUnstakeForm()
    checkCurrentStakedAmount({ expectedAmountSupplied: '0' })
  })
})
