import type { QueryData } from '@ui/features/queries/util'
import type { useGaugeListing } from './queries/gauge-listing.query'

export type CreateVoteMutation = { gaugeAddress: string; description: string }
export type CreateVoteForm = CreateVoteMutation & { pinataJwt: string | undefined }
export type SkipVoteForm = { gaugeAddress: string; listing?: QueryData<typeof useGaugeListing> }
