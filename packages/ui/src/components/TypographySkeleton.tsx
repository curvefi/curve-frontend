import type { ReactNode } from 'react'
import Stack, { type StackProps } from '@mui/material/Stack'
import Typography, { type TypographyProps } from '@mui/material/Typography'
import { UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import { ErrorIconButton } from '@ui/components/ErrorIconButton'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { WithWrapper } from '@ui/components/WithWrapper'
import type { QueryProp } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import type { TypographyVariantKey } from '@ui/features/themes/typography'
import { PLACEHOLDERS } from '@ui/lib/skeleton'

type TypographySkeletonProps = Omit<TypographyProps, 'children' | 'variant'> & {
  query: QueryProp<ReactNode>
  variant?: TypographyVariantKey
  /** The placeholder to use in the skeleton. */
  placeholder: keyof typeof PLACEHOLDERS
  /** The fallback to use when the query is not loading and has no data. */
  fallback?: string | false
  skeletonSx?: TypographyProps['sx']
}

export const TypographySkeleton = ({
  query: { data, error, isLoading },
  placeholder,
  fallback = UNAVAILABLE_NOTATION,
  skeletonSx,
  component,
  variant = 'bodyMRegular',
  ...props
}: TypographySkeletonProps) => (
  <WithSkeleton
    loading={isLoading && data == null && !error}
    component={component === 'span' ? 'span' : 'div'}
    sx={skeletonSx}
  >
    <WithWrapper<StackProps>
      shouldWrap={error}
      Wrapper={Stack}
      component={component === 'span' ? 'span' : 'div'}
      direction="row"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: maybe(data, () => SizesAndSpaces.Spacing.xxs) }}
    >
      {error && <ErrorIconButton error={error} typographyVariant={variant} />}
      <Typography {...(component && { component })} variant={variant} {...props}>
        {data ?? (!error && (isLoading ? PLACEHOLDERS[placeholder] : fallback))}
      </Typography>
    </WithWrapper>
  </WithSkeleton>
)
