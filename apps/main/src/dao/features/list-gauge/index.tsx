import Button from '@mui/material/Button'
import { FormPlacementProvider } from '@ui/features/form-context/FormPlacementProvider'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t } from '@ui/lib/i18n'
import { ListGaugeModal } from './components/ListGaugeModal'

export const ListGauge = () => {
  const [isOpen, open, close, , setOpen] = useSwitch()

  return (
    <>
      <Button size="small" onClick={open}>{t`List a gauge`}</Button>
      {isOpen !== undefined && (
        <FormPlacementProvider placement="inline">
          <ListGaugeModal open={isOpen} onClose={close} onTransitionExited={() => setOpen(undefined)} />
        </FormPlacementProvider>
      )}
    </>
  )
}
