import { type Falsy, notFalsy } from '@primitives/objects.utils'
import { useMutation } from '@tanstack/react-query'

type MutationStep<TVariables> = readonly [
  mutate: (variables: TVariables) => Promise<unknown>,
  variables: NoInfer<TVariables>,
]

/** Runs mutations sequentially, skipping falsy steps and failing on the first error. */
export const useChainedMutation = <TVariables extends unknown[]>(
  ...steps: { [K in keyof TVariables]: MutationStep<TVariables[K]> | Falsy }
) =>
  useMutation({
    mutationFn: async () => {
      for (const [mutate, variables] of notFalsy(...steps)) await mutate(variables)
    },
  })
