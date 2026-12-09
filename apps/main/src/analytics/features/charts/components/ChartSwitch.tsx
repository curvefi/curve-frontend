import { type ComponentType, type ReactNode, useState } from 'react'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'

type SwitchableChart = { label: string; Chart: ComponentType<{ toggle?: ReactNode }> }

/** Shows one chart at a time in the same card; the toggle sits in the chart's card actions, like ChartHeader's buttons group. */
export function ChartSwitch({ charts }: { charts: SwitchableChart[] }) {
  const [active, setActive] = useState(0)
  const { Chart } = charts[active]
  return (
    <Chart
      toggle={
        <ToggleButtonGroup exclusive value={active} onChange={(_, i: number | null) => i != null && setActive(i)}>
          {charts.map(({ label }, i) => (
            <ToggleButton key={label} value={i} size="small">
              {label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      }
    />
  )
}
