import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import Typography, { type TypographyProps } from '@mui/material/Typography'
import { UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { ErrorIconButton } from '@ui/components/ErrorIconButton'
import { WithSkeleton } from '@ui/components/WithSkeleton'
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
    <Typography {...(component && { component })} variant={variant} {...props}>
      {query.error && (
        <Box component="span" sx={{ marginInlineEnd: query.data != null ? SizesAndSpaces.Spacing.xxs : 0 }}>
          <ErrorIconButton error={query.error} typographyVariant={variant} />
        </Box>
      )}
      {query.data != null
        ? format
          ? format(query.data)
          : query.data
        : !query.error && (query.isLoading ? PLACEHOLDERS[placeholder] : fallback)}
    </Typography>
  </WithSkeleton>
)
