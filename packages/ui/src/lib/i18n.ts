import { ReactNode } from 'react'
import { notFalsy } from '@primitives/objects.utils'

/**
 * Placeholder for a translation function, so that we can introduce a real one later.
 * @param key Key to translate. This is an array if there are variables to interpolate.
 * @param template Variables to interpolate. They are appended to the keys of the same index.
 * @returns The original string, or the string with the variables interpolated.
 */
export const t = (key: string | readonly string[], ...template: unknown[]) =>
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/restrict-template-expressions -- Existing violation before enabling this rule.
  Array.isArray(key) ? key.map((k, i) => (i < template.length ? `${k}${template[i]}` : k)).join('') : (key as string)

/** Joins words into a sentence list: `a`, `a and b`, `a, b and c`. */
export const joinWithAnd = (words: readonly string[]) =>
  notFalsy(words.slice(0, -1).join(', '), words.at(-1)).join(` ${t`and`} `)

/**
 * Placeholder for a translation component, so that we can introduce a real one later.
 * @param children The text to translate.
 */
export const Trans = ({ children }: { children: ReactNode }) => children

export const isChinese = () => typeof navigator !== 'undefined' && (navigator.languages?.[0]?.startsWith('zh') ?? false)
