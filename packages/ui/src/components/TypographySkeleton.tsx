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

type TypographySkeletonProps<T> = Omit<TypographyProps, 'children' | 'variant'> & {
  variant?: TypographyVariantKey
  /** The placeholder to use in the skeleton. */
  placeholder: keyof typeof PLACEHOLDERS
  /** The fallback to use when the query is not loading and has no data. */
  fallback?: string | false
  skeletonSx?: TypographyProps['sx']
} & (
    | { query: QueryProp<ReactNode>; format?: never }
    | { query: QueryProp<T>; format: (data: NonNullable<T>) => ReactNode }
  )

export const TypographySkeleton = <T,>({
  query,
  format,
  placeholder,
  fallback = UNAVAILABLE_NOTATION,
  skeletonSx,
  component,
  variant = 'bodyMRegular',
  ...props
}: TypographySkeletonProps<T>) => (
  <WithSkeleton
    loading={query.isLoading && query.data == null && !query.error}
    component={component === 'span' ? 'span' : 'div'}
    sx={skeletonSx}
  >
    <WithWrapper<StackProps>
      shouldWrap={query.error}
      Wrapper={Stack}
      component={component === 'span' ? 'span' : 'div'}
      direction="row"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: maybe(query.data, () => SizesAndSpaces.Spacing.xxs) }}
    >
      {query.error && <ErrorIconButton error={query.error} typographyVariant={variant} />}
      <Typography {...(component && { component })} variant={variant} {...props}>
        {query.data == null
          ? !query.error && (query.isLoading ? PLACEHOLDERS[placeholder] : fallback)
          : format
            ? format(query.data)
            : query.data}
      </Typography>
    </WithWrapper>
  </WithSkeleton>
)
