import { RefuelFormList } from '@/dex/features/manage-pool/components/RefuelFormList'
import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { getActionInfo, getActionValue } from '@cy/support/helpers/llamalend/action-info.helpers'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { constQ } from '@ui/features/queries/util'

type RefuelFormListProps = Parameters<typeof RefuelFormList>[0]

const baseProps = {
  values: { tokenAAmount: undefined, tokenBAmount: undefined },
  tokenARate: constQ(1),
  tokenBRate: constQ(2),
  poolTvl: constQ(1_000),
} satisfies RefuelFormListProps

const mountRefuelFormList = (props: RefuelFormListProps) => {
  cy.mount(
    <ComponentTestWrapper>
      <RefuelFormList {...props} />
    </ComponentTestWrapper>,
  )
}

describe('RefuelFormList', () => {
  it('shows empty projections until an amount is entered', () => {
    mountRefuelFormList(baseProps)

    ;['size', 'weekly', 'bi-weekly', 'monthly'].map(name =>
      getActionInfo(`refuel-${name}-action-info`, 'ui.render')
        .not('.MuiSkeleton-root *', TIMEOUTS['ui.render'])
        .should('have.text', '-'),
    )
  })

  it('calculates the pool share and yearly projections from token amounts', () => {
    mountRefuelFormList({ ...baseProps, values: { tokenAAmount: '2', tokenBAmount: '3' } })

    getActionValue('refuel-size-action-info', 'ui.render').should('equal', '0.80%')
    getActionValue('refuel-weekly-action-info', 'ui.render').should('equal', '41.60%')
    getActionValue('refuel-bi-weekly-action-info', 'ui.render').should('equal', '20.80%')
    getActionValue('refuel-monthly-action-info', 'ui.render').should('equal', '9.60%')
  })

  it('falls back when pricing or TVL data is unavailable', () => {
    mountRefuelFormList({
      ...baseProps,
      values: { tokenAAmount: '10', tokenBAmount: undefined },
      tokenBRate: constQ(undefined),
    })

    getActionValue('refuel-size-action-info', 'ui.render').should('be.undefined')
    getActionValue('refuel-weekly-action-info', 'ui.render').should('be.undefined')
    getActionValue('refuel-bi-weekly-action-info', 'ui.render').should('be.undefined')
    getActionValue('refuel-monthly-action-info', 'ui.render').should('be.undefined')
  })
})
