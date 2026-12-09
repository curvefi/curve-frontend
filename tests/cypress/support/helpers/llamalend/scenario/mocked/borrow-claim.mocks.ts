import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import { TEST_TX_HASH } from '@cy/support/helpers/test-account'
import type { Decimal } from '@primitives/decimal.utils'
import { notFalsy } from '@primitives/objects.utils'
import { createStub, createTransactionStub } from '../../test-stub.utils'
import { borrowClaimAssert } from './assert/borrow-claim'
import { createMockLendMarket, createMockLlamaApi } from './llama-api.mocks'

export const createBorrowClaimScenario = ({ chainId, claimableCrv }: { chainId: number; claimableCrv: Decimal }) => {
  const collateralRewards = {
    claimableCrv: createStub(claimableCrv),
    estimateGas: { claimCrv: createStub(77_000) },
    claimCrv: createTransactionStub(TEST_TX_HASH),
  } satisfies Pick<LendMarketTemplate['collateralRewards'], 'claimableCrv' | 'estimateGas' | 'claimCrv'>
  const market = createMockLendMarket({ version: 'v2', collateralRewards })
  const shouldClaimCrv = Number(claimableCrv) > 0

  return {
    market,
    llamaApi: createMockLlamaApi(chainId, market),
    expected: {
      shouldClaimCrv,
      crvButtonDisabled: !shouldClaimCrv,
      table: {
        rows: notFalsy(shouldClaimCrv && { amount: claimableCrv, symbol: 'CRV', notional: Number(claimableCrv) }),
        totalNotional: shouldClaimCrv ? Number(claimableCrv) : undefined,
      },
    },
    assert: borrowClaimAssert({ shouldClaimCrv, collateralRewards }),
  }
}
