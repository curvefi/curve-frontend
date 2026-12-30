import type { NetworkDict } from '@/llamalend/llamalend.types'
import { LoanFormTokenInput } from '@/llamalend/widgets/action-card/LoanFormTokenInput'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { t } from '@ui/lib/i18n'
import { useMarketContext } from '../../market-context'
import { useUnstakeForm } from '../hooks/useUnstakeForm'
import { AlertUnstakeOnly } from './alerts/AlertUnstakeOnly'
import { UnstakeSupplyInfoList } from './UnstakeSupplyInfoList'

type UnstakeFormProps<ChainId extends IChainId> = { networks: NetworkDict<ChainId> }

const TEST_ID_PREFIX = 'supply-unstake'

export const UnstakeForm = <ChainId extends IChainId>({ networks }: UnstakeFormProps<ChainId>) => {
  const { chainId, controllerAddress } = useMarketContext<ChainId>()
  const network = networks[chainId]
  const blockchainId = network.blockchainId

  const { form, isPending, isLoading, onSubmit, borrowToken, unstakeError, max, userAddress } = useUnstakeForm({
    network,
  })

  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <UnstakeSupplyInfoList
          form={form}
          params={form.params}
          borrowToken={borrowToken}
          controllerAddress={controllerAddress}
        />
      }
    >
      <LoanFormTokenInput
        label={t`Amount to unstake`}
        token={borrowToken}
        blockchainId={blockchainId}
        name="unstakeAssets"
        form={form}
        max={max}
        relatedFields={['unstakeShares']}
        testId={`${TEST_ID_PREFIX}-input`}
        network={network}
        positionBalance={{ position: max, tooltip: t`Staked amount` }}
        onValueChange={value => form.update({ isFull: value === max.data }, { mode: 'immediate' })}
      />
      {Number(max.data) > 0 && <AlertUnstakeOnly />}

      <EvmFormButton
        pending={isPending}
        loading={isLoading}
        disabled={form.isDisabled}
        label={t`Unstake`}
        testId={`${TEST_ID_PREFIX}-submit-button`}
      />

      <FormAlerts
        error={unstakeError}
        formErrors={form.formState.visibleErrors}
        handledErrors={['unstakeAssets', 'unstakeShares', 'maxUnstakeAssets']}
        userAddress={userAddress}
      />
    </Form>
  )
}
