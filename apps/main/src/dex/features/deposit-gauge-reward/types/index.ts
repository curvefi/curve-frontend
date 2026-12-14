import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'

export type DepositRewardFormValues = {
  rewardTokenId: Address | undefined
  amount: Decimal | undefined
  epoch: number | undefined
}

export type DepositRewardCalculatedValues = { userBalance?: Decimal }

export type DepositRewardForm = DepositRewardFormValues & DepositRewardCalculatedValues
