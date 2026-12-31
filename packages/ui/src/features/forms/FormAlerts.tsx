import { useState } from 'react'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe, notFalsy, type Nullish } from '@primitives/objects.utils'
import { CopyIconButton } from '@ui/components/CopyIconButton'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { getErrorMessage } from '@ui/features/errors/errors.util'
import { type QueryProp } from '@ui/features/queries/util'
import { ErrorReportModal } from '@ui/features/report-error/ErrorReportModal'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { usePreviousValue } from '@ui/hooks/usePreviousValue'
import { Cross2Icon } from '@ui/icons/Cross2Icon'
import { t } from '@ui/lib/i18n'
import { getPriceImpactPercent, getPriceImpactSeverity, type PriceImpact } from '@ui/lib/price-impact.util'

type FormErrors<Field extends string> = readonly (readonly [Field, string])[]

type FormAlertProps<Field extends string> = {
  /** Error from a single submission action. */
  error?: Error | null
  /** Errors from independently submitted actions. */
  submissionErrors?: readonly Error[]
  /** List of form errors */
  formErrors: FormErrors<Field>
  /** List of fields that have their errors already displayed elsewhere */
  handledErrors: readonly Field[]
  userAddress: Address | Nullish
}

const { Spacing } = SizesAndSpaces

export const FormAlerts = <Field extends string>({
  error,
  submissionErrors,
  formErrors,
  handledErrors,
  userAddress,
}: FormAlertProps<Field>) => {
  const [reportingError, setReportingError] = useState<Error | null>(null)
  const [dismissedErrors, setDismissedErrors] = useState<Error[]>([])

  const unhandledErrors = formErrors.filter(([field]) => !handledErrors.includes(field))
  return (
    <>
      {unhandledErrors.length > 0 && (
        <Alert variant="outlined" severity="warning" data-testid="loan-form-errors">
          <AlertTitle>{t`Please correct the errors`}</AlertTitle>
          {unhandledErrors.map(([field, message]) => (
            <Box key={[field, message].join(': ')} data-testid={`loan-form-error-${field}`}>
              {message}
            </Box>
          ))}
        </Alert>
      )}
      {notFalsy(error, ...(submissionErrors ?? [])).map(
        (error, index) =>
          !dismissedErrors.includes(error) && (
            <Alert
              // eslint-disable-next-line @eslint-react/no-array-index-key -- Error messages can repeat, and dismissal uses object identity.
              key={index}
              variant="outlined"
              severity="error"
              sx={{ overflowWrap: 'anywhere' }} // break anywhere as there is often JSON in the error breaking the design
              data-testid="loan-alert-error"
              action={
                <IconButton
                  color="ghost"
                  size="extraSmall"
                  title={t`Dismiss error`}
                  data-testid="dismiss-loan-alert-error"
                  onClick={() => setDismissedErrors(previous => [...previous, error])}
                >
                  <Cross2Icon />
                </IconButton>
              }
            >
              <AlertTitle>{t`An error occurred`}</AlertTitle>
              <Stack sx={{ gap: Spacing.xs, width: '100%' }}>
                <Box
                  component="span"
                  data-testid="loan-alert-error-message"
                  sx={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 5, overflow: 'hidden' }}
                >
                  {getErrorMessage(error)}
                </Box>
                <Stack direction="row" sx={{ alignSelf: 'flex-end', alignItems: 'center', gap: Spacing.xxs }}>
                  <CopyIconButton
                    copyText={getErrorMessage(error)}
                    label={t`Copy error message`}
                    confirmationText={t`Error message copied to clipboard`}
                    confirmationMessage="" // confirmation title is enough
                    color="ghost"
                    data-testid="copy-loan-alert-error"
                  />
                  <Button color="ghost" size="extraSmall" onClick={() => setReportingError(error)}>
                    {t`Submit error report`}
                  </Button>
                </Stack>
              </Stack>
            </Alert>
          ),
      )}
      <ErrorReportModal
        context={{ error: reportingError, title: 'LoanFormError', subtitle: maybe(reportingError, getErrorMessage) }}
        isOpen={!!reportingError}
        onClose={() => setReportingError(null)}
        userAddress={userAddress}
      />
    </>
  )
}

/**
 * Inline alert displayed when price impact exceeds the threshold.
 * Shows above the submit button to make high price impact visible without opening the accordion.
 */
export const HighPriceImpactAlert = ({
  priceImpact: { data, isLoading, error },
  fullRepayPriceImpact,
}: {
  priceImpact: QueryProp<PriceImpact | Decimal | null>
  fullRepayPriceImpact?: QueryProp<PriceImpact | Decimal | null>
}) => {
  const severity = getPriceImpactSeverity(data)
  const prevSeverity = usePreviousValue(severity)
  const { data: fullRepayImpact, error: fullRepayError } = fullRepayPriceImpact ?? {}
  return (
    <>
      {(severity || (prevSeverity && isLoading)) && (
        <WithSkeleton loading={isLoading}>
          <Alert severity={severity ?? 'warning'} data-testid="high-price-impact-alert" variant="outlined">
            <AlertTitle>
              {t`High price impact:`} -{formatNumber(getPriceImpactPercent(data), 'percent.rate')}
            </AlertTitle>
            {t`Consider reducing the amount or waiting for better market conditions.`}
          </Alert>
        </WithSkeleton>
      )}
      {getPriceImpactSeverity(fullRepayImpact) && (
        <Alert severity="warning" variant="outlined" data-testid="full-repay-price-impact-alert">
          <AlertTitle>{t`Repay price impact`}</AlertTitle>
          {t`Selling all your collateral now has an estimated ${formatNumber(getPriceImpactPercent(fullRepayImpact), 'percent.rate')} price impact.`}
        </Alert>
      )}
      {error && (
        <Alert severity="error" data-testid="high-price-impact-error">
          <AlertTitle>{t`Cannot ${data ? t`refresh` : t`determine`} price impact`}</AlertTitle>
          {error.message}
        </Alert>
      )}
      {fullRepayError && (
        <Alert severity="error">
          <AlertTitle>{t`Cannot ${fullRepayImpact ? t`refresh` : t`determine`} repayment price impact`}</AlertTitle>
          {fullRepayError.message}
        </Alert>
      )}
    </>
  )
}
