import { createPublicClient, encodeFunctionData, erc20Abi, http, type PublicClient } from 'viem'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { mainnet } from 'viem/chains'
import { abi as votingAbi } from '@/dao/abis/AragonVoting'
import { abi as gaugeControllerAbi } from '@/dao/abis/GaugeControllerAdmin'
import { abi as gaugeAbi } from '@/dao/abis/LiquidityGauge'
import { ListGauge } from '@/dao/features/list-gauge'
import { networks } from '@/dao/networks'
import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { setupMockedDaoComponentTest } from '@cy/support/helpers/dao/test-context.helpers'
import { fundUserWithCrvUsd } from '@cy/support/helpers/llamalend/fork/supply-setup.helpers'
import { createTenderlyWagmiConfigFromVNet, createVirtualTestnet } from '@cy/support/helpers/tenderly'
import { getRpcUrls } from '@cy/support/helpers/tenderly/vnet'
import { createVirtualNetworkSnapshot, type VnetSnapshot } from '@cy/support/helpers/tenderly/vnet-snapshot'
import { advanceVirtualNetworkClock } from '@cy/support/helpers/tenderly/vnet-time'
import { sendAdminTransaction } from '@cy/support/helpers/tenderly/vnet-tx'
import { submitAndExpectToast } from '@cy/support/helpers/toast.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { CurveProvider } from '@evm-ui/features/connect-wallet'
import { ARAGON_OWNERSHIP_VOTING, CRVUSD_ADDRESS, GAUGE_CONTROLLER, GAUGE_LISTER } from '@evm-ui/utils'
import { TIME_FRAMES } from '@ui/lib/time'

const POOL = '0x159A866f13f3931e256946Ad7D921D18aCBC599f'
const GAUGE = '0x456ba8aa2aa07c26a6b5d5a6a029ab754fb851c2'
const MEMBERSHIP = {
  address: GAUGE_CONTROLLER,
  abi: gaugeControllerAbi,
  functionName: 'gauge_types',
  args: [GAUGE],
} as const
const ACTIVATION_VOTE = 1544n
const TRANSACTIONS = '**/vnets/*/transactions'
const APPROVAL = 'Approved crvUSD for gauge listing'
const submit = () => cy.get('[data-testid="list-gauge-submit"]', TIMEOUTS['tenderly.contractRead']).click()

describe('Skip the vote (RPC)', () => {
  const { address } = privateKeyToAccount(generatePrivateKey())
  const getVirtualNetwork = createVirtualTestnet(uuid => ({ slug: `list-gauge-${uuid}` }))
  let client: PublicClient
  let snapshot: VnetSnapshot

  before(() => {
    const vnet = getVirtualNetwork()
    const { adminRpcUrl, publicRpcUrl } = getRpcUrls(vnet)
    client = createPublicClient({ chain: mainnet, transport: http(publicRpcUrl) })
    fundUserWithCrvUsd({ vnet, userAddress: address, crvUsdAmount: '10000', ethAmount: '1' })

    cy.then(TIMEOUTS['tenderly.contractRead'], async () => {
      const [pool, membership, vote] = await client.multicall({
        contracts: [
          { address: GAUGE, abi: gaugeAbi, functionName: 'lp_token' },
          MEMBERSHIP,
          { address: ARAGON_OWNERSHIP_VOTING, abi: votingAbi, functionName: 'getVote', args: [ACTIVATION_VOTE] },
        ],
      })
      expect(pool.result).to.equal(POOL)
      expect(membership.status, 'Fixture gauge must still be unlisted on mainnet').to.equal('failure')
      if (vote.error) throw vote.error
      return vote.result
    }).then(([open, executed]) => {
      // On forks before the lister's activation, execute the actual DAO setup proposal after voting ends.
      // TODO: Can be removed once proposal is live.
      if (executed) return
      if (open) advanceVirtualNetworkClock({ vnet, seconds: TIME_FRAMES.WEEK })
      sendAdminTransaction({
        adminRpcUrl,
        client,
        from: address,
        to: ARAGON_OWNERSHIP_VOTING,
        data: encodeFunctionData({ abi: votingAbi, functionName: 'executeVote', args: [ACTIVATION_VOTE] }),
      })
    })

    snapshot = createVirtualNetworkSnapshot({ vnet })
    snapshot.capture()
  })

  beforeEach(() => {
    setupMockedDaoComponentTest()
    cy.intercept('GET', '/api/router/v1/votium', { body: { rewardPerDollarBribe: 1.253 } })
    snapshot.revert()
    const config = createTenderlyWagmiConfigFromVNet({ vnet: getVirtualNetwork(), account: address })
    cy.mount(
      <ComponentTestWrapper config={config} autoConnect>
        <CurveProvider app="dao" network={networks[mainnet.id]} onChainUnavailable={console.error}>
          <ListGauge />
        </CurveProvider>
      </ComponentTestWrapper>,
    )
    cy.contains('button', 'List a gauge', TIMEOUTS['ui.render']).click()
    cy.get('#gauge-address').type(GAUGE)
  })

  it('approves crvUSD and registers the gauge', () => {
    cy.contains('≈125%').should('be.visible')
    cy.contains('$1.25 of CRV per $1').should('be.visible')
    submitAndExpectToast(submit, { message: 'Gauge listed', approvalMessage: APPROVAL }, 'tenderly.submit')
    cy.get('#gauge-address').should('not.exist')
    cy.contains('[role="dialog"] button', 'Close').should('be.visible')

    cy.then(TIMEOUTS['tenderly.contractRead'], async () => {
      const [gaugeType, balance] = await client.multicall({
        allowFailure: false,
        contracts: [MEMBERSHIP, { address: CRVUSD_ADDRESS, abi: erc20Abi, functionName: 'balanceOf', args: [address] }],
      })
      expect(gaugeType).to.equal(0n)
      expect(balance).to.equal(0n)
    })
  })

  it('keeps the gauge and reuses the approval when retrying a failed listing', () => {
    let rejectFirstListing = true
    let approvalCount = 0
    cy.intercept<{ callArgs: { to: string } }>('POST', TRANSACTIONS, req => {
      const to = req.body.callArgs.to.toLowerCase()
      if (to === CRVUSD_ADDRESS) approvalCount++
      if (rejectFirstListing && to === GAUGE_LISTER) {
        rejectFirstListing = false
        req.reply(400)
      }
    })
    submitAndExpectToast(
      submit,
      { type: 'error', message: 'Transaction failed', approvalMessage: APPROVAL },
      'tenderly.submit',
    )
    cy.get('#gauge-address').should('have.value', GAUGE)
    submitAndExpectToast(submit, { message: 'Gauge listed' }, 'tenderly.submit')
    cy.then(() => {
      expect(approvalCount).to.equal(1)
    })
  })
})
