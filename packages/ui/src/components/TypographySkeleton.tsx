import type { ReactNode } from 'react'
import Typography, { type TypographyProps } from '@mui/material/Typography'
import { UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import type { QueryProp } from '@ui/features/queries/util'
import { PLACEHOLDERS } from '@ui/lib/skeleton'

type TypographySkeletonProps<T> = Omit<TypographyProps, 'children'> & {
  placeholder: keyof typeof PLACEHOLDERS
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
  ...props
}: TypographySkeletonProps<T>) => (
  <WithSkeleton query={query} component={component === 'span' ? 'span' : 'div'} sx={skeletonSx}>
    <Typography {...(component && { component })} {...props}>
      {query.data != null
        ? format
          ? format(query.data)
          : query.data
        : query.isLoading
          ? PLACEHOLDERS[placeholder]
          : !query.error && fallback}
    </Typography>
  </WithSkeleton>
)
