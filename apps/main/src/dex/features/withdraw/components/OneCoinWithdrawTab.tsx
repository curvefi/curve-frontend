import { OneCoinWithdrawForm } from '@ui/features/pool-forms/withdraw/OneCoinWithdrawForm'
import { useOneCoinWithdrawForm } from '../hooks/useOneCoinWithdrawForm'
import { WithdrawActionInfoList } from './WithdrawActionInfoList'

export const OneCoinWithdrawTab = () => {
  const result = useOneCoinWithdrawForm()
  return <OneCoinWithdrawForm {...result} footer={<WithdrawActionInfoList {...result} />} />
}
