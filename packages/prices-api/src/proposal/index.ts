import { addQueryString, fetchJson, FetchError } from '@primitives/fetch.utils'
import { getHost, type Options } from '..'
import * as Schema from './schema'

export type * from './schema'
export { proposalStatus as proposalStatusSchema } from './schema'

export async function getProposals(
  page: number,
  pagination = 10,
  search: string,
  type: Schema.ProposalType | 'all',
  status: Schema.ProposalStatus,
  options?: Options & { sortBy?: Schema.ProposalSortField; sortOrder?: Schema.ProposalSortOrder },
) {
  const host = getHost(options)
  const query = addQueryString({
    pagination,
    page,
    search_string: search,
    type_filter: type,
    status_filter: status,
    sort_by: options?.sortBy,
    sort_direction: options?.sortOrder,
  })
  const response = await fetchJson(`${host}/v1/dao/proposals${query}`, options)

  return Schema.getProposalsResponse.parse(response)
}

export async function getProposal(
  proposalId: number,
  proposalType: Schema.ProposalType,
  txHash?: string,
  options?: Options,
) {
  const host = getHost(options)
  const response = await fetchJson(
    `${host}/v1/dao/proposals/details/${proposalType}/${proposalId}${txHash ? `?tx_hash=${txHash}` : ''}`,
    options,
  )

  return Schema.getProposalDetailsResponse.parse(response)
}

export async function getUserProposalVotes(user: string, page = 1, pagination = 100, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(
    `${host}/v1/dao/proposals/votes/user/${user}?pagination=${pagination}&page=${page}`,
    options,
  )

  return Schema.getUserProposalVotesResponse.parse(response)
}

export async function getUserProposalVote(
  user: string,
  proposalId: number,
  proposalType: Schema.ProposalType,
  txHash?: string,
  options?: Options,
) {
  const pagination = 100
  let page = 1

  // This is a paged search rather than collection pagination: keep fetching until
  // the matching vote is found, while paginate only collects pages until exhausted.
  while (true) {
    const userVotes = await getUserProposalVotes(user, page, pagination, options)
    const userVote = userVotes.find(
      item =>
        item.proposal.id === proposalId &&
        item.proposal.type === proposalType &&
        (!txHash || item.proposal.txCreation === txHash || item.votes.some(vote => vote.txHash === txHash)),
    )

    if (userVote) {
      return userVote
    }

    if (userVotes.length < pagination) {
      const message = `Fetch error 404 for user proposal vote: ${user}/${proposalType}/${proposalId}`
      throw new FetchError(404, message, message)
    }

    page += 1
  }
}
