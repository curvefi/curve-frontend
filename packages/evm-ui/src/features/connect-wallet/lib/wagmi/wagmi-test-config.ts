import { http } from 'viem'
import { generatePrivateKey } from 'viem/accounts'
import { mainnet } from 'viem/chains'
import { createTestWallet } from '@evm-ui/test/wallet'
import type { Hex } from '@primitives/address.utils'
import { createWagmiConfig } from './wagmi-config'

type CreateTestWagmiConfigOptions = { account?: Hex }

export const createTestWagmiConfig = ({ account = generatePrivateKey() }: CreateTestWagmiConfigOptions = {}) =>
  createWagmiConfig({
    chains: [mainnet],
    connectors: [createTestWallet({ account, chain: mainnet })],
    transports: { [mainnet.id]: http() },
  })
