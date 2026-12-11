import { useMemo } from 'react'
import type { Chain } from 'viem'
import { fromEntries } from '@primitives/objects.utils'
import { createChain } from './chains'
import { createTransport, defaultGetRpcUrls } from './transports'
import { createWagmiConfig } from './wagmi-config'

export const useWagmiConfig = (chainIds: number[] | undefined) =>
  useMemo(() => {
    if (chainIds == null) return
    const chains = chainIds.map(chainId => createChain(chainId, defaultGetRpcUrls)) as [Chain, ...Chain[]]
    return createWagmiConfig({
      chains,
      transports: fromEntries(chainIds.map(chainId => [chainId, createTransport(chainId, defaultGetRpcUrls)] as const)),
    })
  }, [chainIds])
