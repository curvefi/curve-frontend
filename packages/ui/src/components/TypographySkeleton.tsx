import type { ReactNode } from 'react'
import Typography, { type TypographyProps } from '@mui/material/Typography'
import { UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import type { QueryProp } from '@ui/features/queries/util'

type TypographySkeletonProps<T> = Omit<TypographyProps, 'children'> & {
  placeholder: ReactNode
  fallback?: ReactNode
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
  <WithSkeleton
    loading={query.isLoading && query.data == null}
    component={component === 'span' ? 'span' : 'div'}
    sx={skeletonSx}
  >
    <Typography {...(component && { component })} {...props}>
      {query.data != null
        ? format
          ? format(query.data)
          : query.data
        : query.isLoading
          ? placeholder
          : !query.error && fallback}
    </Typography>
  </WithSkeleton>
)
