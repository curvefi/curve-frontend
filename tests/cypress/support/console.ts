import { pick } from '@primitives/objects.utils'

const formatConsoleArgument = (arg: unknown) => {
  if (!arg || typeof arg !== 'object') return arg
  const seen = new WeakSet<object>()

  const serializeObject = (value: object) => {
    seen.add(value)
    return Object.prototype.toString.call(value) === '[object Error]'
      ? { ...value, ...pick(value as Error, 'name', 'message', 'stack', 'cause') }
      : value
  }

  try {
    return JSON.stringify(arg, (_, value: unknown) =>
      typeof value === 'bigint'
        ? value.toString()
        : !value || typeof value !== 'object'
          ? value
          : seen.has(value)
            ? '[Circular]'
            : serializeObject(value),
    )
  } catch (error) {
    return `[Unserializable console argument: ${error}]`
  }
}

/** Serialize arguments before Chromium flattens browser console output to text. */
export const serializeConsole = (console: Console) => {
  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    const original = console[level].bind(console)
    console[level] = (...args: unknown[]) => original(...args.map(formatConsoleArgument))
  }
}
