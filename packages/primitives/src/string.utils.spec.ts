import { describe, expect, it } from 'vitest'
import { truncateText } from './string.utils'

describe('truncateText', () => {
  it('keeps short and exactly 300-character text unchanged', () => {
    expect(truncateText(null, 300)).toBe('')
    expect(truncateText('', 300)).toBe('')
    expect(truncateText('hello', 300)).toBe('hello')
    expect(truncateText('a'.repeat(300), 300)).toBe('a'.repeat(300))
    expect(truncateText('a'.repeat(299) + '😀', 300)).toBe('a'.repeat(299) + '😀')
  })

  it('truncates longer text without splitting code points', () => {
    expect(truncateText('a'.repeat(299) + '😀z', 300)).toBe('a'.repeat(299) + '😀...')
    expect(truncateText('a'.repeat(300) + '😀', 300)).toBe('a'.repeat(300) + '...')
    expect(truncateText('😀'.repeat(301), 300)).toBe('😀'.repeat(300) + '...')
  })

  it('preserves the existing ellipsis and slicing for ASCII text', () => {
    expect(truncateText('a'.repeat(301), 300)).toBe('a'.repeat(300) + '...')
    expect(truncateText('a'.repeat(10000), 300)).toBe('a'.repeat(300) + '...')
    expect(truncateText('hello', 0)).toBe('...')
    expect(truncateText('hello', -1)).toBe('hell...')
  })
})
