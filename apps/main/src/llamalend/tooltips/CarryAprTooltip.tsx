import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const CARRY_APR_TITLE = t`Carry APR`

type CarryAprTooltipProps = {
  /** Whether the yield multiple shows below the Carry APR */
  hasYieldMultiple?: boolean
}

const CarryAprDescription = ({ hasYieldMultiple }: CarryAprTooltipProps) => (
  <>
    <TooltipDescription
      text={t`≈ Yearly return on your equity at current rates: yield and incentives, minus interest.`}
    />
    {hasYieldMultiple && (
      <TooltipDescription
        text={t`The figure below is Carry APR ÷ collateral yield: how many times the collateral yield you earn.`}
      />
    )}
  </>
)

export const CarryAprTooltipContent = (props: CarryAprTooltipProps) => (
  <TooltipWrapper>
    <CarryAprDescription {...props} />
    <TooltipFormula
      formula={t`Carry APR = (C × y + X × yₓ − D × (B − I)) ÷ E`}
      terms={[
        { symbol: 'C', label: t`collateral tokens × oracle price` },
        { symbol: 'X', label: t`borrow tokens your collateral was converted into` },
        { symbol: 'D', label: t`debt` },
        { symbol: 'E', label: t`equity` },
        { symbol: 'y', label: t`collateral yield APR, with LP trading fees and CRV` },
        { symbol: 'yₓ', label: t`yield APR of the converted tokens` },
        { symbol: 'B', label: t`Borrow APR` },
        { symbol: 'I', label: t`borrow incentives APR, points excluded` },
      ]}
    />
  </TooltipWrapper>
)

export const carryAprTooltip = (props: CarryAprTooltipProps = {}) => ({
  title: CARRY_APR_TITLE,
  body: <CarryAprTooltipContent {...props} />,
})

/** A table cell explains itself with its own values: the formula stays in the column header */
export const carryAprCellTooltip = (props: CarryAprTooltipProps) => ({
  title: CARRY_APR_TITLE,
  body: (
    <TooltipWrapper>
      <CarryAprDescription {...props} />
    </TooltipWrapper>
  ),
})
