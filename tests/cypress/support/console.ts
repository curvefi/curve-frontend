import { pick } from '@primitives/objects.utils'

const formatConsoleArgument = (arg: unknown) => {
  if (!arg || typeof arg !== 'object') return arg
  let ancestors: { value: object; serialized: object }[] = []

  try {
    return JSON.stringify(arg, function (_, value: unknown) {
      if (typeof value === 'bigint') return value.toString()
      if (!value || typeof value !== 'object') return value

      ancestors = ancestors.slice(0, ancestors.findLastIndex(ancestor => ancestor.serialized === this) + 1)
      if (ancestors.some(ancestor => ancestor.value === value)) return '[Circular]'

      const serialized =
        Object.prototype.toString.call(value) === '[object Error]'
          ? { ...value, ...pick(value as Error, 'name', 'message', 'stack', 'cause') }
          : value

      ancestors = [...ancestors, { value, serialized }]
      return serialized
    })
  } catch (error) {
    return `[Unserializable console argument: ${error}]`
  }
}

/** Serialize arguments before Chromium flattens browser console output to text. */
export const serializeConsole = (console: Console) => {
  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    const original = console[level].bind(console)
    console[level] = (...args: unknown[]) => {
      const formatted = args.map(formatConsoleArgument)
      original(...(typeof args[0] !== 'string' && typeof formatted[0] === 'string' ? ['%s', ...formatted] : formatted))
    }
  }
}
