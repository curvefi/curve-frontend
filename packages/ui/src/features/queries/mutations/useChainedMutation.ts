import { type Falsy, notFalsy } from '@primitives/objects.utils'
import { useMutation } from '@tanstack/react-query'

type MutationStep<TVariables> = readonly [
  mutate: (variables: TVariables, options?: { onSuccess?: () => void; onError?: (error: unknown) => void }) => void,
  variables: NoInfer<TVariables>,
]

/** Runs mutations sequentially, skipping falsy steps and failing on the first error. */
export const useChainedMutation = <TVariables extends unknown[]>(
  ...steps: { [K in keyof TVariables]: MutationStep<TVariables[K]> | Falsy }
) =>
  useMutation({
    mutationFn: () =>
      new Promise<void>((resolve, reject) => {
        const run = ([step, ...rest]: MutationStep<TVariables[number]>[]) =>
          step ? step[0](step[1], { onSuccess: () => run(rest), onError: reject }) : resolve()
        run(notFalsy(...steps))
      }),
  })
