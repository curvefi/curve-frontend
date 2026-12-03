import Typography from '@mui/material/Typography'
import { noop } from '@tanstack/react-query'
import { PLACEHOLDERS, Skeleton } from '@ui/components/Skeleton'
import { LargeTokenInput } from '@ui/features/forms/controls/LargeTokenInput/LargeTokenInput'

export const LargeTokenInputSkeleton = () => (
  <Skeleton category="content.fullWidth">
    <LargeTokenInput
      name="loading"
      onBalance={noop}
      label={PLACEHOLDERS.inputLabel}
      tokenSelector={<Typography variant="bodyMBold">{PLACEHOLDERS.tokenSymbol}</Typography>}
      walletBalance={{ balance: '0', symbol: PLACEHOLDERS.tokenSymbol }}
      inputBalanceUsd="0"
    />
  </Skeleton>
)
