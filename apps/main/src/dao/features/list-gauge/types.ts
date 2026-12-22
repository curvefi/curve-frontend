import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import type { AllowUndefined, QueryData } from '@ui/features/queries/util'
import type { useGaugeListingEligibility } from './queries/gauge-listing-eligibility.query'

export type CreateVoteMutation = { gaugeAddress: Address; description: string }
export type CreateVoteForm = AllowUndefined<CreateVoteMutation, 'gaugeAddress'> & { pinataJwt: string | undefined }

export type SkipVoteMutation = {
  gaugeAddress: Address
  listing: QueryData<typeof useGaugeListingEligibility>
  fee: Decimal
}
export type SkipVoteForm = AllowUndefined<SkipVoteMutation & { balance: Decimal }>
export type SkipVoteFormValues = Pick<SkipVoteForm, 'gaugeAddress'>
