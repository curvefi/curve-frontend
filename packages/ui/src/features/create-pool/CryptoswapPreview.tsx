import type { ComponentProps } from 'react'
import { CryptoswapLiquidityDepthPreview } from '@ui/features/create-pool/CryptoswapLiquidityDepthPreview'
import type { PoolTypeOption } from '@ui/features/create-pool/types'

export const CryptoswapPreview = ({
  amplification,
  gamma,
  initialPrices,
  tokenCount,
}: ComponentProps<NonNullable<PoolTypeOption['CurvePreview']>>) =>
  tokenCount === 2 ||
  (tokenCount === 3 && (
    <CryptoswapLiquidityDepthPreview
      amplification={amplification}
      gamma={gamma}
      initialPrice={initialPrices?.[0]}
      tokenCount={tokenCount}
    />
  ))
