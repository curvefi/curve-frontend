import ButtonBase from '@mui/material/ButtonBase'
import Typography from '@mui/material/Typography'
import { formatDate } from '@primitives/date.utils'
import { ExternalLink } from '@ui/components/ExternalLink'
import { InlineTableCell } from '@ui/components/InlineTableCell'
import { Tooltip } from '@ui/components/Tooltip'
import { useCopyToClipboard } from '@ui/hooks/useCopyToClipboard'
import { useCurrentDate } from '@ui/hooks/useCurrentDate'
import { t } from '@ui/lib/i18n'
import { relativeTime } from '@ui/lib/time'

// TODO: There's a lot of overlap with AddressCell regarding tooltip & copying functionality. We need to refactor that later.
export const RelativeTimeCell = ({
  timestamp,
  txHash,
  txUrl,
}: {
  timestamp: Date
  txHash: string | null
  txUrl?: string | null
}) => {
  const copyTxHash = useCopyToClipboard({ copyText: txHash ?? undefined })

  return (
    <InlineTableCell sx={{ alignItems: 'end', whiteSpace: 'nowrap' }}>
      <Tooltip
        title={formatDate(timestamp, 'long')}
        body={txUrl && <ExternalLink href={txUrl} label={t`View on explorer`} />}
        placement="top"
        clickable={!!txUrl}
        describeChild
      >
        <Typography
          component={txHash ? ButtonBase : 'span'}
          variant="tableCellValue"
          onClick={txHash ? copyTxHash : undefined}
          sx={txHash ? { '&:hover': { textDecoration: 'underline' } } : undefined}
        >
          {relativeTime(useCurrentDate().getTime(), timestamp.getTime(), 'short')}
        </Typography>
      </Tooltip>
    </InlineTableCell>
  )
}
