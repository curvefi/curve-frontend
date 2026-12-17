import { custom, type RpcTransactionReceipt, zeroAddress } from 'viem'
import { TEST_PRIVATE_KEY, TEST_TX_HASH } from '@cy/support/helpers/test-account'
import { createImpersonationWallet } from '@evm-ui/features/connect-wallet/impersonation/impersonation-wallet'
import { createChain } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { defaultGetRpcUrls } from '@evm-ui/features/connect-wallet/lib/wagmi/transports'
import { createWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import { Chain } from '@primitives/network.utils'

const testTransactionReceipt: RpcTransactionReceipt = {
  blockHash: `0x${'0'.repeat(64)}` as const,
  blockNumber: '0x1',
  contractAddress: null,
  cumulativeGasUsed: '0x5208',
  effectiveGasPrice: '0x1',
  from: zeroAddress,
  gasUsed: '0x5208',
  logs: [],
  logsBloom: `0x${'0'.repeat(512)}` as const,
  status: '0x1',
  to: zeroAddress,
  transactionHash: TEST_TX_HASH,
  transactionIndex: '0x0',
  type: '0x2',
}

const mockedReceiptTransport = custom(
  {
    request: ({ method, params }: { method: string; params?: unknown[] }): Promise<unknown> => {
      const [hash] = params ?? []
      if (method === 'eth_getTransactionReceipt' && hash === TEST_TX_HASH)
        return Promise.resolve(testTransactionReceipt)
      const error = new Error(`Unmocked RPC request: ${method} ${JSON.stringify(params)}`)
      // Contract reads can swallow RPC errors with allowFailure, so also fail the test directly.
      reportError(error)
      return Promise.reject(error)
    },
  },
  { retryCount: 0 },
)

const mainnet = createChain(Chain.Ethereum, defaultGetRpcUrls)

export const mockedWagmiConfig = createWagmiConfig({
  chains: [mainnet],
  connectors: [createImpersonationWallet({ account: TEST_PRIVATE_KEY, chain: mainnet })],
  transports: { [mainnet.id]: mockedReceiptTransport },
})
