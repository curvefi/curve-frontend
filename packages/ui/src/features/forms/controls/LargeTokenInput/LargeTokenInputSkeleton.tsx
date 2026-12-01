import Typography from '@mui/material/Typography'
import { PLACEHOLDER_TEXT } from '@primitives/number.utils'
import { noop } from '@tanstack/react-query'
import { Skeleton } from '@ui/components/Skeleton'
import { LargeTokenInput } from '@ui/features/forms/controls/LargeTokenInput/LargeTokenInput'

export const LargeTokenInputSkeleton = () => (
  <Skeleton category="content.fullWidth">
    <LargeTokenInput
      name="loading"
      onBalance={noop}
      label={PLACEHOLDER_TEXT}
      tokenSelector={<Typography variant="bodyMBold">{PLACEHOLDER_TEXT}</Typography>}
      walletBalance={{ balance: '0', symbol: PLACEHOLDER_TEXT }}
      inputBalanceUsd="0"
    />
  </Skeleton>
)
