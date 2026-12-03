import { group, skipWhen, test } from 'vest'
import type { AddRewardFormValues } from '@/dex/features/add-gauge-reward-token/types'
import type { DepositRewardForm } from '@/dex/features/deposit-gauge-reward/types'
import {
  addressValidationFn,
  amountValidationFn,
  tokenIdValidationFn,
} from '@evm-ui/queries/validation/basic-validation'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { curvePoolValidationGroup, poolValidationGroup } from '@evm-ui/queries/validation/pool-validation'
import { formatNumber } from '@primitives/number.utils'
import { amount as toAmount } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { TIME_FRAMES } from '@ui/lib/time'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import {
  AddRewardParams,
  DepositRewardApproveParams,
  DepositRewardParams,
  type GaugeDistributorsParams,
} from '../types'

export const gaugeAddRewardValidationGroup = ({ distributorId, rewardTokenId }: AddRewardParams) =>
  group('gaugeAddRewardValidationGroup', () => {
    test('distributorId', () => addressValidationFn(distributorId))
    test('rewardTokenId', () => tokenIdValidationFn(rewardTokenId))
  })

const gaugeDepositRewardApproveValidationGroup = ({ rewardTokenId, amount, userBalance }: DepositRewardApproveParams) =>
  group('gaugeDepositRewardApproveValidationGroup', () => {
    test('rewardTokenId', () => tokenIdValidationFn(rewardTokenId))
    validateAmount({ rewardTokenId, amount, userBalance })
  })

export const gaugeDepositRewardValidationGroup = ({ rewardTokenId, amount, epoch, userBalance }: DepositRewardParams) =>
  group('gaugeDepositRewardValidationGroup', () => {
    test('rewardTokenId', () => tokenIdValidationFn(rewardTokenId))
    validateAmount({ rewardTokenId, amount, userBalance })
    test('epoch', () => validateEpoch(epoch))
  })

export const gaugeAddRewardFormValidationSuite = createValidationSuite((data: AddRewardFormValues) =>
  gaugeAddRewardValidationGroup(data),
)

export const gaugeDepositRewardFormValidationSuite = createValidationSuite(
  ({ rewardTokenId, amount, epoch, userBalance }: DepositRewardForm) => {
    test('rewardTokenId', () => tokenIdValidationFn(rewardTokenId))
    test('amount', () => {
      amountValidationFn(amount)
      enforce(amount)
        .message(t`Amount must be greater than 0`)
        .gt(0)
    })
    validateBalance({ amount, userBalance }, 'userBalance')
    test('epoch', () => validateEpoch(epoch))
  },
)

export const gaugeAddRewardValidationSuite = createValidationSuite((data: AddRewardParams) => {
  poolValidationGroup(data)
  gaugeAddRewardValidationGroup(data)
})
export const gaugeDepositRewardApproveValidationSuite = createValidationSuite((data: DepositRewardApproveParams) => {
  poolValidationGroup(data)
  gaugeDepositRewardApproveValidationGroup(data)
})
export const gaugeDepositRewardValidationSuite = createValidationSuite((data: DepositRewardParams) => {
  poolValidationGroup(data)
  gaugeDepositRewardValidationGroup(data)
})
export const gaugeDistributorsValidationSuite = createValidationSuite(
  ({ chainId, poolAddress, userAddress }: GaugeDistributorsParams) => {
    curvePoolValidationGroup({ chainId, poolAddress })
    evmAddressValidationGroup({ evmAddress: userAddress })
  },
)

const validateEpoch = (epoch: unknown) => {
  enforce(epoch)
    .message(t`Epoch is required`)
    .isNotEmpty()
    .message(t`Epoch should be a positive number`)
    .isPositiveNumber()
    .message(t`Epoch must be a multiple of a week`)
    .condition((epoch: unknown) => typeof epoch === 'number' && epoch % TIME_FRAMES.WEEK === 0)
}

const validateAmount = ({ rewardTokenId, amount, userBalance }: DepositRewardApproveParams) => {
  test('amount', () => amountValidationFn(amount))
  skipWhen(!rewardTokenId || !amount, () => validateBalance({ amount, userBalance }, 'amount'))
}

const validateBalance = ({ amount, userBalance }: DepositRewardApproveParams, field: 'amount' | 'userBalance') => {
  test(field, () => {
    enforce(userBalance)
      .message(t`Wallet balance is zero for the selected reward token`)
      .condition(userBalance => userBalance != null && +userBalance > 0)
  })

  skipWhen(!amount || userBalance == null, () => {
    test(field, () => {
      enforce(amount)
        .message(
          t`Amount ${formatNumber(toAmount(amount), 'token.balance')} > wallet balance ${formatNumber(toAmount(userBalance), 'token.balance')}`,
        )
        .condition(amount => +amount <= +userBalance!)
    })
  })
}
