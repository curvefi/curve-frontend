import type { ReactNode } from 'react'
import Stack, { type StackProps } from '@mui/material/Stack'
import Typography, { type TypographyProps } from '@mui/material/Typography'
import { UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { ErrorIconButton } from '@ui/components/ErrorIconButton'
import { Spinner } from '@ui/components/Spinner'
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
  /** Show the error tooltip without a copy button when nested inside another button. */
  disableErrorButton?: boolean
}

const { Spacing } = SizesAndSpaces

export const TypographySkeleton = ({
  query: { data, error, isLoading },
  placeholder,
  fallback = UNAVAILABLE_NOTATION,
  skeletonSx,
  component,
  variant = 'bodyMRegular',
  disableErrorButton = false,
  ...props
}: TypographySkeletonProps) => (
  <WithSkeleton
    loading={isLoading && data == null && !error}
    component={component === 'span' ? 'span' : 'div'}
    sx={skeletonSx}
  >
    <WithWrapper<StackProps>
      shouldWrap={error ?? (isLoading && data != null)}
      Wrapper={Stack}
      component={component === 'span' ? 'span' : 'div'}
      direction="row"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: Spacing.xxs }}
    >
      {error && <ErrorIconButton error={error} typographyVariant={variant} interactive={!disableErrorButton} />}
      <Typography {...(component && { component })} variant={variant} {...props}>
        {data ?? (!error && (isLoading ? PLACEHOLDERS[placeholder] : fallback))}
      </Typography>
      {isLoading && (error ?? data) != null && (
        <Spinner typographyVariant={variant} sx={{ margin: 0, alignSelf: 'center' }} />
      )}
    </WithWrapper>
  </WithSkeleton>
)
