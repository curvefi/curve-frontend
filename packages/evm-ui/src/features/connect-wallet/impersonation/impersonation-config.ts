import { http } from 'viem'
import { generatePrivateKey } from 'viem/accounts'
import { mainnet } from 'viem/chains'
import type { Hex } from '@primitives/address.utils'
import { createWagmiConfig } from '../lib/wagmi/wagmi-config'
import { createImpersonationWallet } from './impersonation-wallet'

export const createImpersonationConfig = ({ account = generatePrivateKey() }: { account?: Hex } = {}) =>
  createWagmiConfig({
    chains: [mainnet],
    connectors: [createImpersonationWallet({ account, chain: mainnet })],
    transports: { [mainnet.id]: http() },
  })
