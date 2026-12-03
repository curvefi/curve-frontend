it('prints browser console levels and structured arguments', () => {
  const circular: Record<string, unknown> = {}
  circular.self = circular

  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    // eslint-disable-next-line no-console -- Verify every console level reaches CI.
    console[level](
      `CHROMIUM_LOG_PROBE:${level}`,
      { amount: 123n, nested: { ok: true } },
      new Error('Logging probe', { cause: new Error('Probe cause') }),
      circular,
    )
  }
})
