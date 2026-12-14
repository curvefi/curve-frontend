import Stack from '@mui/material/Stack'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { CircularProgress } from '@ui/components/CircularProgress'

const meta: Meta<typeof CircularProgress> = {
  title: 'UI/Components/CircularProgress',
  component: CircularProgress,
  argTypes: { percent: { control: { type: 'range', min: 0, max: 100, step: 1 } } },
  args: { percent: 51.36, size: 'medium' },
}

export default meta
type Story = StoryObj<typeof CircularProgress>

export const Default: Story = {}

export const Values: Story = {
  render: () => (
    <Stack direction="row" sx={{ gap: 2 }}>
      {[0, 0.5, 8.1, 33.75, 51.36, 75, 100].map(percent => (
        <CircularProgress key={percent} percent={percent} size="medium" />
      ))}
    </Stack>
  ),
}
