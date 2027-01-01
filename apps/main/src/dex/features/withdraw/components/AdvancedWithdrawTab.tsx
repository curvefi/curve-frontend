import { AdvancedWithdrawForm } from '@ui/features/pool-forms/withdraw/AdvancedWithdrawForm'
import { useAdvancedWithdrawForm } from '../hooks/useAdvancedWithdrawForm'
import { WithdrawActionInfoList } from './WithdrawActionInfoList'

export const AdvancedWithdrawTab = () => {
  const result = useAdvancedWithdrawForm()
  return <AdvancedWithdrawForm {...result} footer={<WithdrawActionInfoList {...result} />} />
}
