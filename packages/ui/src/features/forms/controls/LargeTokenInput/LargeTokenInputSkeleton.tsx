import Typography from '@mui/material/Typography'
import { noop } from '@tanstack/react-query'
import { Skeleton } from '@ui/components/Skeleton'
import { LargeTokenInput } from '@ui/features/forms/controls/LargeTokenInput/LargeTokenInput'

export const LargeTokenInputSkeleton = () => (
  <Skeleton category="content.fullWidth">
    <LargeTokenInput
      name="loading"
      onBalance={noop}
      label={<Skeleton category="content.text" />}
      tokenSelector={
        <Typography variant="bodyMBold">
          <Skeleton category="content.text" />
        </Typography>
      }
      walletBalance={{ balance: '0', symbol: '' }}
      inputBalanceUsd="0"
    />
  </Skeleton>
)
