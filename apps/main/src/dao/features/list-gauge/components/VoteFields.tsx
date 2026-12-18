import FormControl from '@mui/material/FormControl'
import FormLabel from '@mui/material/FormLabel'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { useSwitch } from '@ui/hooks/useSwitch'
import { EyeClosed } from '@ui/icons/EyeClosed'
import { EyeOpen } from '@ui/icons/EyeOpen'
import { t } from '@ui/lib/i18n'
import type { useCreateVoteForm } from '../hooks/useCreateVoteForm'

export const VoteFields = ({ vote }: { vote: ReturnType<typeof useCreateVoteForm> }) => {
  const { form, isPending, descriptionError, pinataJwtError, setPinataJwt } = vote
  const [showPinataJwt, , , togglePinataJwt] = useSwitch(false)

  return (
    <>
      <FormControl fullWidth error={!!descriptionError}>
        <FormLabel>{t`Vote description`}</FormLabel>
        <TextField
          fullWidth
          disabled={isPending}
          error={!!descriptionError}
          helperText={descriptionError}
          value={form.values.description}
          onChange={e => form.update({ description: e.target.value })}
        />
      </FormControl>

      <FormControl fullWidth error={!!pinataJwtError}>
        <FormLabel>{t`Pinata JWT`}</FormLabel>
        <TextField
          fullWidth
          disabled={isPending}
          error={!!pinataJwtError}
          helperText={
            pinataJwtError ??
            t`Enable the "pinFileToIPFS" legacy endpoint when creating your API key, otherwise it will not work.`
          }
          type={showPinataJwt ? 'text' : 'password'}
          placeholder={t`eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`}
          value={form.values.pinataJwt ?? ''}
          onChange={e => setPinataJwt(e.target.value)}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={togglePinataJwt}>
                    {showPinataJwt ? <EyeClosed /> : <EyeOpen />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </FormControl>

      <FormAlerts
        error={vote.error}
        formErrors={form.formState.visibleErrors}
        handledErrors={['gaugeAddress', 'description', 'pinataJwt']}
        userAddress={vote.userAddress}
      />
    </>
  )
}
