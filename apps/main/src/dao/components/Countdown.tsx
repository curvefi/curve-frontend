import { styled } from 'styled-components'
import { useVotingTimeLeft } from '../hooks/useVotingTimeLeft'

export const Countdown = ({
  startDate,
  endDate,
  className,
}: Parameters<typeof useVotingTimeLeft>[0] & { className?: string }) => (
  <CountdownContainer className={className}>
    <p>{useVotingTimeLeft({ startDate, endDate }) || '-'}</p>
  </CountdownContainer>
)

const CountdownContainer = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  font-size: var(--font-size-2);
  font-weight: var(--bold);
  font-variant-numeric: tabular-nums;
`
