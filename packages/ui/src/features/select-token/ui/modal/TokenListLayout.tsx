import type { ReactNode } from 'react'
import Stack from '@mui/material/Stack'
import { SearchField } from '@ui/components/SearchField'
import { TabsSwitcher, type TabsSwitcherProps } from '@ui/components/Tabs/TabsSwitcher'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing } = SizesAndSpaces

type Props<T extends string> = {
  search?: { onSearch: (value: string) => void; value?: string; placeholder?: string; testId?: string }
  beforeTabs?: ReactNode
  tabs: Pick<TabsSwitcherProps<T>, 'value' | 'onChange' | 'options' | 'testIdPrefix'>
  children: ReactNode
}

export const TokenListLayout = <T extends string>({ search, beforeTabs, tabs, children }: Props<T>) => (
  <Stack sx={{ gap: Spacing.sm, overflowY: 'auto' }}>
    {search && (
      <SearchField
        name="tokenName"
        data-testid={search.testId}
        value={search.value}
        placeholder={search.placeholder}
        onSearch={search.onSearch}
      />
    )}
    {beforeTabs}
    {tabs.options.length > 1 && <TabsSwitcher variant="underlined" size="small" {...tabs} />}
    {children}
  </Stack>
)
