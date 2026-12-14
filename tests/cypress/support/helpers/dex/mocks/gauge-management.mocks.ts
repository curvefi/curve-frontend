import { defaultNetworks } from '@/dex/lib/networks'
import type { PoolTemplate } from '@curvefi/api/lib/pools'
import { oneAddress } from '@cy/support/generators'
import { TEST_ADDRESS } from '@cy/support/helpers/llamalend/mock-loan-test-data'
import { createSyncStub } from '@cy/support/helpers/llamalend/test-stub.utils'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import type { Address } from '@primitives/address.utils'
import { queryClient } from '@ui/features/queries/query-client'

export const createBaseGaugePool = ({
  chainId,
  rewardTokenId,
  gaugeOverrides,
}: {
  chainId: number
  rewardTokenId: Address
  gaugeOverrides: Partial<Omit<PoolTemplate['gauge'], 'estimateGas'>> & {
    estimateGas: Partial<PoolTemplate['gauge']['estimateGas']>
  }
}) => {
  const pool = {
    address: oneAddress(),
    isPlain: true,
    underlyingCoinAddresses: [],
    underlyingCoins: [],
    wrappedCoinAddresses: [],
    wrappedCoins: [],
    gauge: { address: oneAddress(), ...gaugeOverrides },
  } as unknown as PoolTemplate
  const curve = {
    chainId,
    signerAddress: TEST_ADDRESS,
    isNoRPC: false,
    getPool: createSyncStub(pool),
    getNetworkConstants: createSyncStub({ ALIASES: { crv: oneAddress() } }),
    setCustomFeeData: createSyncStub(undefined),
  } as unknown as CurveApi

  queryClient.setQueryData([{ name: 'networks', version: 5 }], defaultNetworks)
  cy.intercept('GET', `**/api/router/v1/tokens?chainId=${chainId}`, {
    body: { [rewardTokenId]: { symbol: 'REWARD', decimals: 18 } },
  })
  return { curve, pool }
}
