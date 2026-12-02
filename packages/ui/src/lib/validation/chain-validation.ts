import { group, test } from 'vest'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

export const chainValidationGroup = ({ chainId }: FieldsOf<{ chainId: number }>) =>
  group('chainValidation', () => {
    test('chainId', () => {
      enforce(chainId).message('Chain ID is required').isNotEmpty().message('Invalid chain ID').isNumber()
    })
  })

export const chainValidationSuite = createValidationSuite(chainValidationGroup)
