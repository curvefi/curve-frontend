import type { ReactNode } from 'react'
import type { IconButtonProps } from '@mui/material/IconButton'
import Stack, { type StackProps } from '@mui/material/Stack'
import Typography, { type TypographyProps } from '@mui/material/Typography'
import { maybe } from '@primitives/objects.utils'
import { ErrorIconButton } from '@ui/components/ErrorIconButton'
import { LabelTooltipIcon } from '@ui/components/LabelTooltipIcon'
import { Tooltip, type TooltipProps } from '@ui/components/Tooltip'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import { WithWrapper } from '@ui/components/WithWrapper'
import { type QueryOrValue, type QueryProp, toQuery, toValue } from '@ui/features/queries/util'
import { IconButtonIconSize } from '@ui/features/themes/components/button/mui-icon-button'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import type { TypographyVariantKey } from '@ui/features/themes/typography'
import { useCopyToClipboard } from '@ui/hooks/useCopyToClipboard'
import { ArrowRightIcon } from '@ui/icons/ArrowRightIcon'
import { applySxProps } from '@ui/lib/mui'

const { Spacing, ButtonSize, IconSize } = SizesAndSpaces

export type ActionInfoSize = 'small' | 'medium'

export type ActionInfoProps = {
  /** Label displayed on the left side */
  label: QueryOrValue<ReactNode>
  /** Optional tooltip content shown next to the label with an info icon */
  labelTooltip?: Omit<TooltipProps, 'children'>
  /** Custom color for the label text */
  labelColor?: TypographyProps['color']
  /** Custom color for the primary displayed value text */
  valueColor?: TypographyProps['color']
  /** Optional content to display to the left of the value */
  valueLeft?: QueryOrValue<ReactNode>
  /** Optional content to display to the right of the value */
  valueRight?: QueryOrValue<ReactNode>
  /** Tooltip text to display when hovering over the value */
  valueTooltip?: QueryOrValue<ReactNode>
  /** Value to copy from the primary displayed value when clicked. */
  copyValue?: string
  /** Formats the copied value only when clicked. */
  format?: (text: string) => string
  /** Size of the component */
  size?: ActionInfoSize
  /** Test ID for the component */
  testId?: string
  /** Additional styles */
  sx?: StackProps['sx']

  /** Current value, displayed as the primary value when no future query is supplied. */
  value: QueryProp<ReactNode> | undefined
  /** Expected value after the action. Omit when no projection is intended. */
  futureValue?: QueryProp<ReactNode>
  /** Custom color for the current value text. */
  currentValueColor?: TypographyProps['color']
}

const DEFAULT_SIZE: ActionInfoSize = 'medium'

const labelSize = { small: 'bodyXsRegular', medium: 'bodyMRegular' } as const satisfies Record<
  ActionInfoSize,
  TypographyVariantKey
>

const currentValueSize = labelSize

const valueSize = { small: 'bodyXsBold', medium: 'bodyMBold' } as const satisfies Record<
  ActionInfoSize,
  TypographyVariantKey
>

const iconButtonSize = { small: 'extraExtraSmall', medium: 'extraSmall' } satisfies Record<
  ActionInfoSize,
  IconButtonProps['size']
>

const rowHeight: Record<ActionInfoSize, string> = { small: ButtonSize.xxs, medium: ButtonSize.xs }

type ValueDecoratorProps = Pick<ActionInfoProps, 'size' | 'valueColor' | 'testId'> & { value?: QueryOrValue<ReactNode> }

const ValueTypography = ({
  size = DEFAULT_SIZE,
  valueColor,
  testId,
  value,
  copyValue,
  onClick,
}: ValueDecoratorProps & { copyValue?: string; onClick?: () => void }) => {
  const query = toQuery(value)
  return (
    <TypographySkeleton
      query={query}
      placeholder="amount"
      variant={valueSize[size]}
      color={query.error ? 'error' : (valueColor ?? 'textPrimary')}
      component="div"
      data-testid={testId}
      data-value={copyValue ?? query.data}
      onClick={onClick}
      sx={onClick && { cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
    />
  )
}

/** Renders a value as a typography (same variant and color as the main value) if it's a string, otherwise renders the value directly */
const ValueDecorator = (props: ValueDecoratorProps) => (
  <WithWrapper shouldWrap={typeof toValue(props.value) === 'string'} Wrapper={ValueTypography} {...props}>
    {toValue(props.value)}
  </WithWrapper>
)

export const ActionInfo = (props: ActionInfoProps) => {
  const {
    label,
    labelTooltip,
    labelColor,
    futureValue,
    currentValueColor,
    value: propValue,
    valueColor,
    valueLeft,
    valueRight,
    valueTooltip,
    size = DEFAULT_SIZE,
    copyValue,
    format,
    testId = 'action-info',
    sx,
  } = props
  const [current, future] = [propValue, futureValue].map(q =>
    // we show a single value when the data is the same or when one of the queries is disabled
    q?.data != null || q?.isLoading || q?.error ? q : undefined,
  )
  const showPrevious = current && future && current.data !== future.data

  const buttonSize = iconButtonSize[size]
  const iconSize = IconButtonIconSize[buttonSize]
  const tooltip = toValue(valueTooltip)

  const copyToClipboard = useCopyToClipboard({ copyText: copyValue, format })

  return (
    <Stack
      direction="row"
      data-testid={testId}
      sx={applySxProps({ alignItems: 'center', columnGap: Spacing.sm, minHeight: rowHeight[size] }, sx)}
    >
      <Typography
        variant={labelSize[size]}
        color={labelColor ?? 'textSecondary'}
        component="div"
        sx={{ flexGrow: 1, textAlign: 'start', whiteSpace: 'nowrap' }}
      >
        {toValue(label)}
        <LabelTooltipIcon tooltip={labelTooltip} />
      </Typography>
      <Stack direction="row" className="ActionInfo-valueGroup" sx={{ alignItems: 'center', gap: Spacing.xs }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xs, flexWrap: 'wrap', justifyContent: 'end' }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xs }}>
            {showPrevious && (
              <>
                <TypographySkeleton
                  query={current}
                  placeholder="amount"
                  variant={currentValueSize[size]}
                  color={current.error ? 'error' : (currentValueColor ?? 'textTertiary')}
                  data-testid={`${testId}-previous`}
                  data-value={current.data}
                  sx={{ whiteSpace: 'nowrap' }}
                />
                <ArrowRightIcon
                  sx={{ color: t => t.palette.text.tertiary, width: IconSize[iconSize], height: IconSize[iconSize] }}
                />
              </>
            )}

            <Tooltip title={tooltip} placement="top" clickable={!!tooltip} mobileDrawer>
              {/** Additional stack to add some space between left (icon), value and right (icon) */}
              <Stack
                direction="row"
                className="ActionInfo-value"
                sx={{ alignItems: 'center', gap: Spacing.xxs, whiteSpace: 'nowrap' }}
              >
                <ValueDecorator value={valueLeft} size={size} valueColor={valueColor} testId={`${testId}-left`} />

                <ValueTypography
                  size={size}
                  valueColor={valueColor}
                  testId={`${testId}-value`}
                  value={future ?? current}
                  copyValue={copyValue}
                  onClick={copyValue ? copyToClipboard : undefined}
                />
              </Stack>
            </Tooltip>
          </Stack>
          <ValueDecorator value={valueRight} size={size} valueColor={valueColor} testId={`${testId}-right`} />
        </Stack>

        {maybe(current?.error ?? future?.error, error => (
          <ErrorIconButton error={error} size={buttonSize} />
        ))}
      </Stack>
    </Stack>
  )
}
