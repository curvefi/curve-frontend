import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import CircularProgress from '@mui/material/CircularProgress'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { RouterLink } from '@ui/components/RouterLink'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing } = SizesAndSpaces

export type LinkListRow = { key: string; title: string; subtitle?: string; value: ReactNode; href: string }

/** A short ranked list where each row links out: "where to earn now", ecosystem protocols. External hrefs open in a new tab. */
export const LinkListCard = ({
  title,
  rows,
  loading,
  footer,
}: {
  title: string
  rows: LinkListRow[]
  loading: boolean
  footer?: ReactNode
}) => (
  <Card size="small" sx={{ height: '100%' }}>
    <CardHeader title={title} />
    <CardContent component={Stack} sx={{ gap: Spacing.sm }}>
      {loading && !rows.length && <CircularProgress sx={{ alignSelf: 'center' }} />}
      {rows.map(({ key, title, subtitle, value, href }) => {
        const external = href.startsWith('http')
        return (
          <Link
            key={key}
            href={href}
            underline="none"
            color="inherit"
            {...(external ? { target: '_blank', rel: 'noreferrer' } : { component: RouterLink })}
          >
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: Spacing.md }}>
              <Stack>
                <Typography variant="bodyMBold">{title}</Typography>
                {subtitle && (
                  <Typography variant="bodyXsRegular" color="textTertiary">
                    {subtitle}
                  </Typography>
                )}
              </Stack>
              <Typography variant="bodyMBold" sx={{ whiteSpace: 'nowrap' }}>
                {value}
              </Typography>
            </Stack>
          </Link>
        )
      })}
      {footer}
    </CardContent>
  </Card>
)

/** The one call to action at the end of a page or card. */
export const ActionLink = ({ label, href }: { label: string; href: string }) => (
  <Button component={RouterLink} href={href} variant="outlined" size="small" sx={{ alignSelf: 'start' }}>
    {label}
  </Button>
)
