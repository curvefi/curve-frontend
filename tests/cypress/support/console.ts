import { normalize } from '@sentry/core'

function formatInterpolatedArgs(args: unknown[], formatted: unknown[]) {
  let index = 1
  if (typeof args[0] === 'string') {
    formatted[0] = args[0].replace(/%[%sdifoOc]/g, token => {
      if (index >= args.length) return token
      if (token === '%%') return '%'
      const value = String(formatted[index++])
      switch (token) {
        case '%c':
          return ''
        case '%d':
        case '%i':
          return String(parseInt(value, 10))
        case '%f':
          return String(parseFloat(value))
        default:
          return value
      }
    })
  }
  return [formatted[0], ...formatted.slice(index)].map(String)
}

/** Format and serialize arguments before Chromium flattens browser console output to text. */
export const serializeConsole = (console: Console) => {
  if (Cypress.config('isInteractive')) return // don't mock the console when running interactively

  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    const original = console[level].bind(console)
    console[level] = (...args: unknown[]) => {
      if (!args.length) return original()
      const formatted = args.map((arg: unknown) =>
        arg && typeof arg === 'object' ? JSON.stringify(normalize(arg)) : arg,
      )
      original(formatInterpolatedArgs(args, formatted).join(' '))
    }
  }
}
