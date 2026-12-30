import { depositForms, type DepositType } from '@ui/features/pool-forms/deposit/deposit-form.utils'
import { useDepositForm } from '../hooks/useDepositForm'
import { DepositActionInfoList } from './DepositActionInfoList'

export const DepositTab = ({ type }: { type: DepositType }) => {
  const props = useDepositForm()
  const Component = depositForms[type]
  return <Component {...props} footer={<DepositActionInfoList {...props} />} />
}

export const OneCoinDepositTab = () => <DepositTab type="one-coin" />
export const AdvancedDepositTab = () => <DepositTab type="advanced" />
