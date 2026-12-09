import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import type { Nullish } from '@primitives/objects.utils'
import { RouterLink } from '@ui/components/RouterLink'
import { type IconToken } from '@ui/components/TokenIcon'
import { TokenIcons } from '@ui/components/TokenIcons'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

/** The deposit the "earns about" line is worked out for. */
const EXAMPLE_DEPOSIT = 1_000

export type Opportunity = {
  key: string
  title: string
  subtitle: string
  /** In percent, e.g. 12.5 */
  apy: number | Nullish
  /** Defaults to APY; say APR when the rate doesn't compound */
  rate?: string
  href: string
  blockchainId: string
  tokens?: IconToken[]
  action?: string
}

/** Where to earn, as offers: the APY large, what a deposit earns in a year, one button. */
export const OpportunityCards = ({
  title,
  items,
  loading,
}: {
  title: string
  items: Opportunity[]
  loading: boolean
}) => (
  <Card size="small" sx={{ height: '100%' }}>
    <CardHeader title={title} />
    <CardContent>
      {loading && !items.length && <CircularProgress sx={{ display: 'block', marginInline: 'auto' }} />}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: Spacing.sm }}>
        {items.map(({ key, title, subtitle, apy, href, blockchainId, tokens, action, rate }) => (
          <Card key={key} variant="outlined" component={Stack} sx={{ padding: Spacing.md, gap: Spacing.sm }}>
            <Stack direction="row" sx={{ gap: Spacing.sm, alignItems: 'center' }}>
              {!!tokens?.length && <TokenIcons blockchainId={blockchainId} tokens={tokens} size="lg" />}
              <Stack sx={{ minWidth: 0 }}>
                <Typography variant="bodyMBold" noWrap title={title}>
                  {title}
                </Typography>
                <Typography variant="bodyXsRegular" color="textTertiary" noWrap>
                  {subtitle}
                </Typography>
              </Stack>
            </Stack>
            <Stack direction="row" sx={{ gap: Spacing.xs, alignItems: 'baseline' }}>
              <Typography variant="highlightXl" color="success.main">
                {formatNumber(apy, 'percent.value')}
              </Typography>
              <Typography variant="bodySRegular" color="textSecondary">
                {rate ?? t`APY`}
              </Typography>
            </Stack>
            {apy != null && (
              <Typography variant="bodySRegular">
                {t`$1,000 here earns about ${formatNumber((EXAMPLE_DEPOSIT * apy) / 100, { unit: 'dollar', abbreviate: false, decimals: 0 })} a year`}
              </Typography>
            )}
            <Button
              component={RouterLink}
              href={href}
              variant="contained"
              size="small"
              sx={{ marginBlockStart: 'auto' }}
            >
              {action ?? t`Deposit`}
            </Button>
          </Card>
        ))}
      </Box>
    </CardContent>
  </Card>
)
