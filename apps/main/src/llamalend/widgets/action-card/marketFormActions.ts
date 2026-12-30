import type { useControllerApprovalAction } from '@/llamalend/widgets/action-card/hooks/useControllerApprovalAction'
import type { useLowSolvencyAction } from '@/llamalend/widgets/action-card/hooks/useLowSolvencyAction'
import { maybe } from '@primitives/objects.utils'
import { combineFormActions } from '@ui/features/forms'
import type { UseFormHandleSubmit } from '@ui/features/forms/useFormValidation'

/**
 * Runs the market form actions in a fixed order (low solvency, then controller approval) before `onConfirmed`.
 * Each action is optional, pass only the ones the form needs.
 */
export function marketFormActions<
  T extends object,
  A extends {
    lowSolvency?: ReturnType<typeof useLowSolvencyAction>
    controllerApproval?: ReturnType<typeof useControllerApprovalAction>
  },
>(options: A & { handleSubmit: UseFormHandleSubmit<T>; onConfirmed: (values: T) => unknown }) {
  const { handleSubmit, onConfirmed } = options
  const lowSolvency: A['lowSolvency'] = options.lowSolvency
  const controllerApproval: A['controllerApproval'] = options.controllerApproval

  const { getModalProps, ...formActions } = combineFormActions({
    handleSubmit,
    actions: [lowSolvency, controllerApproval],
    onConfirmed,
  })
  return {
    ...formActions,
    solvencyModal: maybe(lowSolvency, getModalProps),
    solvencyAlert: maybe(lowSolvency, ({ disabledAlert }) => disabledAlert),
    controllerApprovalModal: maybe(controllerApproval, action => ({ ...getModalProps(action), gas: action.gas })),
  }
}
