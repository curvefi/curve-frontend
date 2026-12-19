import { test } from 'vest'
import { addressValidationFn } from '@evm-ui/queries/validation/basic-validation'
import { t } from '@ui/lib/i18n'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { CreateVoteForm, CreateVoteMutation } from '../types'

const validateVote = ({ gaugeAddress, description }: CreateVoteMutation) => {
  test('gaugeAddress', () => addressValidationFn(gaugeAddress))
  test('description', t`Description is required`, () => {
    enforce(description).isNotEmpty()
  })
}

export const createVoteValidationSuite = createValidationSuite(validateVote)

export const createVoteFormValidationSuite = createValidationSuite((values: CreateVoteForm) => {
  validateVote(values)
  test('pinataJwt', t`Pinata JWT is required`, () => {
    enforce(values.pinataJwt).isNotEmpty()
  })
})
