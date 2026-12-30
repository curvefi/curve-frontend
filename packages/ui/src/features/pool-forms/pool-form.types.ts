import type { ReactNode } from 'react'
import type { Address } from '@primitives/address.utils'
import type { Nullish } from '@primitives/objects.utils'
import type { FormButtonProps } from '@ui/features/forms/FormButton'
import type { FormSubmitHandler } from '@ui/features/forms/useFormValidation'
import type { QueryProp } from '@ui/features/queries/util'
import type { PoolToken } from './PoolTokenInput'

export type PoolFormProps = {
  tokens: QueryProp<PoolToken>[] | undefined
  onSubmit: FormSubmitHandler
  isPending: boolean
  isLoading: boolean
  wallet: Pick<FormButtonProps, 'connect' | 'isConnected' | 'isConnecting'>
  userAddress: Address | undefined
  error: Error | Nullish
  footer: ReactNode
}
