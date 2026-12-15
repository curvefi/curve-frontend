import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { oneBool } from '@cy/support/generators'
import { createVirtualTestnet } from '@cy/support/helpers/tenderly'
import { getRpcUrls } from '@cy/support/helpers/tenderly/vnet'
import { fundErc20, fundEth } from '@cy/support/helpers/tenderly/vnet-fund'
import { assert } from '@primitives/objects.utils'
import { setupLlv2BorrowingLiquidity } from '../fork/borrow-cap.helpers'
import { setupTenderlyLoan } from '../fork/loan-setup.helpers'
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
      market: LoanTestMarket
      /**
       * `new`: the wallet holds enough eth and collateral to create a loan.
       * `existing`: a loan with the market's loan amounts is opened on the fork.
       */
      loan?: 'new' | 'existing'
    }
  | {
      /** For a market picked on the fork, read once the `before` hooks ran */
      market: () => TestMarket
      chainId: LlamaChainId
      loan?: never
    }
)

/**
 * Forks the chain for a describe block and creates a wallet. With `loan`, the market can borrow and the wallet is
 * funded or already has a loan. Must be called in the describe block, it registers the hooks.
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

  if (!('chainId' in options) && options.loan) {
    const { market, loan } = options
    const { controller, collateral, borrowed, loanAmounts } = market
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
      if (loan === 'existing')
        setupTenderlyLoan({
          vnet: scenario.vnet,
          userAddress,
          collateralAddress: collateral.address,
          controllerAddress: controller,
          collateral: loanAmounts.collateral,
          collateralDecimals: collateral.decimals,
          borrow: loanAmounts.borrow,
          borrowedDecimals: borrowed.decimals,
          range: 10n,
          collateralFundingMultiplier: 2n,
        })
    })
    if (loan === 'new')
      beforeEach(() => {
        const { adminRpcUrl } = getRpcUrls(scenario.vnet)
        fundEth({ adminRpcUrl, amountWei: LOAN_FUND_AMOUNT, recipientAddresses: [userAddress] })
        fundErc20({
          adminRpcUrl,
          amountWei: LOAN_FUND_AMOUNT,
          tokenAddress: collateral.address,
          recipientAddresses: [userAddress],
        })
        cy.log(`Funded some eth and collateral to ${userAddress} in vnet ${scenario.vnet.slug}`)
      })
  }

  beforeEach(() => (hasApi ? mockNewTxCollateralEvents() : blockUnmockedApis()))

  return scenario
}
