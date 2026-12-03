import type { ReactNode } from 'react'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import { maybe } from '@primitives/objects.utils'
import { RouterLink } from '@ui/components/RouterLink'
import { PLACEHOLDERS } from '@ui/components/Skeleton'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import type { QueryProp } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ArrowLeft } from '@ui/icons/ArrowLeft'

const { Spacing } = SizesAndSpaces

const BackButton = ({ href }: { href: string }) => (
  <IconButton size="small" component={RouterLink} href={href}>
    <ArrowLeft />
  </IconButton>
)

export const PageHeader = ({
  title,
  subtitle: subtitle,
  disableUpperCase = false,
  icon,
  titleItems,
  rightItems,
  backHref,
}: {
  title: QueryProp<string>
  subtitle?: QueryProp<string>
  disableUpperCase?: boolean
  backHref?: string
  icon?: ReactNode
  titleItems?: ReactNode
  rightItems?: ReactNode
}) => (
  <Stack
    direction={{ mobile: 'column', desktop: 'row' }}
    sx={{ justifyContent: 'space-between', gap: Spacing.md, paddingBlock: Spacing.sm, flexWrap: 'wrap' }}
  >
    <Stack direction="row" sx={{ alignItems: 'center' }}>
      {backHref && <BackButton href={backHref} />}

      <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.sm }}>
        {icon}

        <Stack>
          <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: Spacing.xs }}>
            {/* headingSBold uppercases text by default but some titles must preserve token symbol casing. */}
            <TypographySkeleton
              query={title}
              placeholder={PLACEHOLDERS.pageTitle}
              fallback={null}
              variant="headingSBold"
              {...(title.data && { 'data-testid': 'page-header-title' })}
              sx={{ overflowWrap: 'anywhere', ...(disableUpperCase && { textTransform: 'none' }) }}
            />

            {titleItems}
          </Stack>

          {maybe(subtitle, query => (
            <TypographySkeleton
              query={query}
              placeholder={PLACEHOLDERS.pageSubtitle}
              fallback={null}
              variant="bodyXsRegular"
              color="textSecondary"
            />
          ))}
        </Stack>
      </Stack>
    </Stack>

    {rightItems}
  </Stack>
)
