import { BigNumber } from 'bignumber.js'
import { type ReactNode, type Ref, useCallback, useId, useImperativeHandle } from 'react'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe, maybes, notFalsy } from '@primitives/objects.utils'
import { ErrorIconButton } from '@ui/components/ErrorIconButton'
import { SelectableChip } from '@ui/components/SelectableChip'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { SliderInput, SliderInputProps } from '@ui/features/forms/controls/SliderInput'
import { type QueryOrValue, toQuery, toValue } from '@ui/features/queries/util'
import { chipSizeClickable } from '@ui/features/themes/components/mui-chip'
import { TRANSITION_FUNCTION } from '@ui/features/themes/design/0_primitives'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useResettableState } from '@ui/hooks/useResettableState'
import { useUnique } from '@ui/hooks/useUnique'
import { decimal, decimalMin } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { PLACEHOLDERS } from '@ui/lib/skeleton'
import { Balance, type Props as BalanceProps } from './Balance'
import { BalanceTextField } from './BalanceTextField'
import { HelperMessage } from './HelperMessage'
import { bigNumEquals } from './large-token-input.utils'

const { Spacing } = SizesAndSpaces

/** A chip can be something like 50% or 'Max', and is shown on the top right on hover on desktop or always visible on tablet and lower. */
type InputChip = {
  /** The chip button label. */
  label: string
  /** The function that returns the new input amount, possibly based on the max balance. */
  newBalance: (() => void) | ((maxBalance?: Decimal) => Decimal | undefined)
  /** Whether the chip selects the maximum balance. */
  isMax?: boolean
}

const [MIN_PERCENTAGE, MAX_PERCENTAGE] = [0, 100]

/** Splits a maximum percentage into evenly spaced percentage steps. */
const createPercentageSteps = (maxPercentage: number, count = 4) =>
  Array.from({ length: count }, (_, i) => ((i + 1) * maxPercentage) / count)

type ChipsPreset = 'max' | 'range'
const CHIPS_PRESETS: Record<ChipsPreset, InputChip[]> = {
  max: [{ label: t`Max`, newBalance: maxBalance => maxBalance, isMax: true }],
  range: createPercentageSteps(MAX_PERCENTAGE).map(p => ({
    label: `${p}%`,
    newBalance: maxBalance => maxBalance && calculateNewBalance(maxBalance, `${p}`),
    isMax: p === MAX_PERCENTAGE,
  })),
}

export type LargeTokenInputRef = { resetBalance: () => void }

export type LargeTokenInputProps = {
  ref?: Ref<LargeTokenInputRef>

  /**
   * The current form value of the input.
   * If undefined, the input is considered uncontrolled.
   */
  value?: Decimal

  /** Validation error for the form value. */
  validationError?: Error | null

  /**
   * The token selector UI element to be rendered.
   *
   * We've chosen to use ReactNode here to prevent coupling the relatively simple
   * LargeTokenInput component with the more complex SelectToken feature. This approach provides better composability,
   * allowing you to:
   *
   * 1. Slot in any token selector implementation
   * 2. Handle the callbacks of the token selector in the parent component
   * 3. Feed props back to LargeTokenInput via its properties
   *
   * See the storybook for simple implementation examples of LargeTokenInput.
   *
   * Note: We'll likely create a new 'feature' component that combines this LargeTokenInput component with
   * a token selector and other required app interactions.
   */
  tokenSelector?: ReactNode

  // TODO: receive a `maxBalance` ReactNode to allow anything to be injected
  /** Optional wallet balance configuration. Omits onClick as clicking the wallet balance is controlled behavior (sets the value in the input field) */
  walletBalance?: Omit<BalanceProps<Decimal>, 'onClick'>

  /** Optional configuration for max balance behavior, which for now are the slider and chips. */
  maxBalance?: {
    balance?: QueryOrValue<Decimal>
    /** Whether to display the percentage slider. */
    showSlider?: boolean
    /** Custom or preset chips to show. */
    chips?: ChipsPreset | InputChip[]
    /** Optional override for the amount selected by a Max-style chip. */
    onMax?: (maxBalance?: Decimal) => void
  }

  /** Optional usd value of the balance given as input. */
  inputBalanceUsd?: QueryOrValue<Decimal>

  /**
   * Optional message to display below the input, called the 'helper message'.
   * Can also be used for displaying an error message.
   * Can be a string or a ReactNode for greater message customization and styling.
   */
  message?: string | ReactNode

  /** Optional label explaining what the input is all about. */
  label?: string

  /** Name attribute for the input element, useful for form handling and identification. */
  name: string

  /** Optional test ID for testing purposes. */
  testId?: string

  /**
   * Whether the input is disabled.
   * IMPORTANT: Whatever in tokenSelector will not be disabled by this component, it needs to be disabled separately.
   * @default false
   */
  disabled?: boolean

  /**
   * Callback function triggered when the balance changes. It may be omitted when read-only.
   * @param balance The new balance value
   */
  onBalance: (balance: Decimal | undefined) => void

  /** Optional props forwarded to the slider */
  sliderProps?: SliderInputProps<Decimal>['sliderProps']

  /** Optional children to be rendered below the input */
  children?: ReactNode
}

/**
 * Calculates a new balance based on a percentage of the maximum balance.
 *
 * This function is used when users interact with percentage-based inputs (like sliders or percentage chips)
 * to determine the corresponding token amount.
 *
 * @param max - The maximum balance available (e.g., wallet balance)
 * @param newPercentage - The percentage to calculate (0-100, can have decimals like "25.5")
 *
 * @returns The calculated balance amount, maintaining the same type as the input `max`
 */
function calculateNewBalance(max: Decimal, newPercentage: Decimal): Decimal {
  // Avoid loss of precision when clicking 'Max' or '100%'.
  if (Number(newPercentage) === 100) return max

  return new BigNumber(max).times(newPercentage).div(100).toFixed() as Decimal
}

/**
 * Calculate percentage based on the new balance and round to 2 decimal places.
 *
 * This function is the inverse of `calculateNewBalance` and is used to update the slider
 * position when the user directly inputs a balance amount. It converts the current balance
 * to a percentage value that can be displayed on UI elements like sliders or progress bars.
 *
 * @param newBalance - The current balance amount to convert to percentage
 * @param max - The maximum balance to calculate percentage against
 */
const calculateNewPercentage = (newBalance: Decimal, max: Decimal) =>
  new BigNumber(newBalance)
    .div(max)
    .times(100)
    .toFixed(2)
    .replace(/\.?0+$/, '') as Decimal

export const LargeTokenInput = ({
  ref,
  tokenSelector,
  walletBalance,
  maxBalance,
  message,
  label,
  name,
  disabled,
  onBalance,
  value,
  validationError,
  inputBalanceUsd: inputBalanceUsdProp,
  testId,
  sliderProps,
  children,
}: LargeTokenInputProps) => {
  const {
    data: inputBalanceUsd,
    isLoading: inputBalanceUsdLoading,
    error: inputBalanceUsdError,
  } = toQuery(inputBalanceUsdProp)
  const showInputUsd = inputBalanceUsd != null || inputBalanceUsdLoading || !!inputBalanceUsdError
  const [balance, setBalance] = useUnique({
    defaultValue: value,
    callback: onBalance,
    // We don't want to trigger onBalance if the value is effectively the same, e.g. "0.0" and "0.00"
    equals: bigNumEquals,
  })

  const chips = typeof maxBalance?.chips === 'string' ? CHIPS_PRESETS[maxBalance.chips] : maxBalance?.chips
  const onMax = maxBalance?.onMax
  const showChips = !!chips?.length
  const { data: maxBalanceValue, isLoading: maxBalanceLoading, error: maxBalanceError } = toQuery(maxBalance?.balance)
  const [percentage, setPercentage] = useResettableState(
    () => (maxBalanceValue && balance ? calculateNewPercentage(balance, maxBalanceValue) : undefined),
    [maxBalanceValue],
  )
  const showSlider = !!maxBalance?.showSlider && (maxBalanceLoading || maxBalanceValue != null)
  const maxDisabled =
    !!disabled || maxBalanceLoading || !!maxBalanceError || (maxBalance?.balance != null && maxBalanceValue == null)
  const isError = !!maxBalanceError || !!validationError

  const handlePercentageChange = useCallback(
    (newPercentage: Decimal | undefined) => {
      setPercentage(newPercentage)
      if (maxBalanceValue != null) setBalance(maybe(newPercentage, p => calculateNewBalance(maxBalanceValue, p)))
    },
    [maxBalanceValue, setBalance, setPercentage],
  )

  const handleBalanceChange = useCallback(
    (newBalance: string | undefined) => {
      // We sanitize values in NumericTextField, but temporary invalid states can still occur (e.g., "-" while typing)
      const decimalBalance = decimal(newBalance)
      setBalance(decimalBalance)
      setPercentage(maybes([decimalBalance, maxBalanceValue], calculateNewPercentage))
    },
    [maxBalanceValue, setBalance, setPercentage],
  )

  const resetBalance = useCallback(() => {
    setPercentage(undefined)
    setBalance(undefined)
  }, [setBalance, setPercentage])

  // Expose reset balance function for parent user to reset both balance and percentage, without lifting up state.
  useImperativeHandle(ref, () => ({ resetBalance }), [resetBalance])

  const walletValue = toValue(walletBalance?.balance)

  const componentId = useId()

  return (
    <Stack
      id={componentId}
      data-testid={testId}
      sx={{
        backgroundColor: t => t.design.Inputs.Large.Default.Fill,
        outline: t => `1px solid ${t.design.Inputs.Base.Default.Border[isError ? 'Error' : 'Default']}`,
        '&:hover': {
          backgroundColor: t => t.design.Inputs.Base.Default.Fill.Hover,
          outlineColor: t => t.design.Inputs.Base.Default.Border.Hover,
        },
        ...(isError && {
          '&:hover': {
            backgroundColor: t => t.design.Inputs.Large.Default.Fill,
            outlineColor: t => t.design.Inputs.Base.Default.Border.Error,
          },
        }),
        ...(disabled && {
          '&:hover': {
            backgroundColor: t => t.design.Inputs.Large.Default.Fill,
            outlineColor: t => t.design.Inputs.Base.Default.Border[isError ? 'Error' : 'Default'],
          },
        }),
      }}
    >
      <Stack sx={{ gap: SizesAndSpaces.LargeTokenInput.RowGap, padding: SizesAndSpaces.LargeTokenInput.PaddingX }}>
        {/** First row is an optional label describing the input and/or chips */}
        {(label || showChips || maxBalanceError) && (
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',

              // Prevent small size difference in inputs when there's only a label and no chips
              minHeight: chipSizeClickable.extraSmall.height,
            }}
          >
            {label && (
              <Typography variant="bodyXsRegular" sx={{ color: t => t.design.Inputs.Text.Label }}>
                {label}
              </Typography>
            )}
            {maxBalanceError && <ErrorIconButton error={maxBalanceError} size="extraExtraSmall" />}

            {showChips && (
              <Stack
                direction="row"
                sx={{
                  gap: Spacing.xxs,
                  flexGrow: 1,
                  justifyContent: 'end',
                  // Hide by default, show on parent hover
                  opacity: { desktop: 0 },
                  transition: `opacity ${TRANSITION_FUNCTION}`,
                  // Show when parent stack is hovered
                  [`#${componentId}:hover &`]: { opacity: 1 },
                }}
              >
                {chips.map(
                  (
                    chip, // todo: refactor chip to button
                  ) => (
                    <SelectableChip
                      key={`input-chip-${chip.label}`}
                      label={
                        <WithSkeleton loading={maxBalanceLoading}>
                          <span>{chip.label}</span>
                        </WithSkeleton>
                      }
                      data-testid={!maxDisabled && `input-chip-${chip.label}`}
                      disabled={maxDisabled}
                      toggle={() => {
                        if (chip.isMax && onMax) return onMax(maxBalanceValue)
                        const newBalance = chip.newBalance(maxBalanceValue)
                        if (newBalance !== undefined) {
                          handleBalanceChange(newBalance)
                        }
                      }}
                      selected={false}
                      size="extraSmall"
                    />
                  ),
                )}
              </Stack>
            )}
          </Stack>
        )}

        {/** Second row containing the token selector and balance input text */}
        <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.md }}>
          <BalanceTextField
            disabled={disabled}
            balance={balance}
            name={name}
            isError={isError}
            onChange={handleBalanceChange}
          />
          {tokenSelector}
        </Stack>

        {/** Third row containing input and max balances */}
        {(!!walletBalance || showInputUsd) && (
          <Stack direction="row" sx={{ justifyContent: 'end' }}>
            {showInputUsd && (
              <Stack direction="row" sx={{ flexGrow: 1, alignItems: 'center', gap: Spacing.xxs }}>
                {inputBalanceUsdError && <ErrorIconButton error={inputBalanceUsdError} size="extraExtraSmall" />}
                <WithSkeleton loading={inputBalanceUsdLoading}>
                  <Typography variant="bodyXsRegular" sx={{ color: t => t.design.Inputs.Text.MetaSubtle }}>
                    ≈ {formatNumber(inputBalanceUsdLoading ? PLACEHOLDERS.usd : inputBalanceUsd, 'usd.amount')}
                  </Typography>
                </WithSkeleton>
              </Stack>
            )}

            {walletBalance && (
              <Balance
                {...walletBalance}
                disabled={maxDisabled || walletBalance.disabled}
                onClick={() =>
                  handleBalanceChange(walletValue && decimalMin(...notFalsy(walletValue, maxBalanceValue)))
                }
              />
            )}
          </Stack>
        )}

        {/** Fourth row showing optional slider for max balance. */}
        {showSlider && (
          <WithSkeleton loading={maxBalanceLoading} category="content.fullWidth">
            <Stack sx={{ zIndex: 1 /* let slider background and border show up */ }}>
              <SliderInput
                name={name}
                disabled={maxDisabled}
                value={percentage ?? `${MIN_PERCENTAGE}`}
                onChange={value => handlePercentageChange(value)}
                sliderProps={{ 'data-rail-background': 'danger', ...sliderProps }}
                min={MIN_PERCENTAGE}
                max={MAX_PERCENTAGE}
                inputProps={{ variant: 'standard', adornment: 'percentage' }}
              />
            </Stack>
          </WithSkeleton>
        )}
      </Stack>
      {/** Fourth row containing optional helper (or error) message */}
      {message && <HelperMessage onNumberClick={setBalance} message={message} isError={isError} />}
      {children}
    </Stack>
  )
}
