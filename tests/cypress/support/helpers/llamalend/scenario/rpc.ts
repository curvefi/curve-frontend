import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { oneBool } from '@cy/support/generators'
import { createVirtualTestnet } from '@cy/support/helpers/tenderly'
import { getRpcUrls } from '@cy/support/helpers/tenderly/vnet'
import { fundErc20, fundEth } from '@cy/support/helpers/tenderly/vnet-fund'
import { assert } from '@primitives/objects.utils'
import { setupLlv2BorrowingLiquidity } from '../fork/borrow-cap.helpers'
import { blockUnmockedApis, mockNewTxCollateralEvents } from '../market-list-mocks'
import type { TestMarket } from '../markets.constants'
import type { LoanTestMarket } from '../markets.utils'
import type { RpcScenario } from './types'

const LOAN_FUND_AMOUNT = '0x3635c9adc5dea00000' // 1000 ETH=1e21 wei

type RpcScenarioOptions = {
  /** Names the fork in Tenderly */
  name: string
  forkBlock?: `${number}` | 'latest'
  /** Tests must work with or without api access, defaults to a random value */
  hasApi?: boolean
} & (
  | {
      /** The market can lend, and the wallet holds enough eth and collateral to create a loan and borrowed tokens to repay it */
      market: LoanTestMarket
    }
  | {
      /** For a market picked on the fork, read once the `before` hooks ran */
      market: () => TestMarket
      chainId: LlamaChainId
    }
)

/**
 * Forks the chain for a describe block and creates a wallet. With a loan test market, the market can lend and the wallet
 * is funded for a new loan. Must be called in the describe block, it registers the hooks.
 */
export const setupRpcScenario = ({
  name,
  forkBlock = 'latest',
  hasApi = oneBool(),
  ...options
}: RpcScenarioOptions) => {
  const chainId = 'chainId' in options ? options.chainId : options.market.chainId
  const getMarket = typeof options.market === 'function' ? options.market : () => options.market as TestMarket
  const privateKey = generatePrivateKey()
  const { address: userAddress } = privateKeyToAccount(privateKey)
  const getVirtualNetwork = createVirtualTestnet(uuid => ({
    slug: `${name}-${uuid}`,
    display_name: `${name} (${uuid})`,
    chain_id: chainId,
    fork_config: { block_number: forkBlock },
  }))

  const scenario: RpcScenario = {
    mode: 'rpc',
    hasApi,
    chainId,
    privateKey,
    userAddress,
    // getters so tests read `scenario.vnet` like the other fields, both only exist once the before hooks ran
    // eslint-disable-next-line local/no-single-line-named-functions
    get vnet() {
      return assert(getVirtualNetwork(), 'The fork is created in a before hook')
    },
    // eslint-disable-next-line local/no-single-line-named-functions
    get market() {
      return assert(getMarket(), 'The market is picked in a before hook')
    },
  }

  if (!('chainId' in options)) {
    const { controller, collateral, borrowed } = options.market
    before(() => {
      const { adminRpcUrl, publicRpcUrl } = getRpcUrls(scenario.vnet)
      setupLlv2BorrowingLiquidity({
        adminRpcUrl,
        publicRpcUrl,
        chainId,
        controllerAddress: controller,
        borrowedAddress: borrowed.address,
        borrowedDecimals: borrowed.decimals,
      })
    })
    beforeEach(() => {
      const { adminRpcUrl } = getRpcUrls(scenario.vnet)
      fundEth({ adminRpcUrl, amountWei: LOAN_FUND_AMOUNT, recipientAddresses: [userAddress] })
      // interest makes the debt larger than what was borrowed, so a full repay needs extra borrowed tokens
      ;[collateral, borrowed].forEach(({ address }) => {
        fundErc20({
          adminRpcUrl,
          amountWei: LOAN_FUND_AMOUNT,
          tokenAddress: address,
          recipientAddresses: [userAddress],
        })
      })
      cy.log(`Funded some eth, collateral and borrowed tokens to ${userAddress} in vnet ${scenario.vnet.slug}`)
      // only the curve router: others can go through pools that need a price pushed seconds ago, which the fork never gets
      cy.intercept({ method: 'GET', pathname: '/api/router/v1/routes' }, req => {
        if (req.query.router !== 'curve') req.reply({ body: [] })
      }).as('routerRoutes')
    })
  }

  beforeEach(() => (hasApi ? mockNewTxCollateralEvents() : blockUnmockedApis()))

  return scenario
}
