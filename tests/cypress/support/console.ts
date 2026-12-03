import { normalize } from '@sentry/core'

/** Serialize arguments before Chromium flattens browser console output to text. */
export const serializeConsole = (console: Console) => {
  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    const original = console[level].bind(console)
    console[level] = (...args: unknown[]) => {
      const formatted = args.map((arg: unknown) =>
        arg && typeof arg === 'object' ? JSON.stringify(normalize(arg)) : arg,
      )
      original(...(typeof args[0] !== 'string' && typeof formatted[0] === 'string' ? ['%s', ...formatted] : formatted))
    }
  }
}
