import { notFalsyArray } from '@primitives/objects.utils'
import type { ValidatedForm } from './useFormValidation'

export type RelatedField<T extends string = string> = T | { field: T[]; ignoreTouched: boolean }

export const getFieldError = (
  { errors, touchedFields }: Pick<ValidatedForm<Record<string, unknown>>['formState'], 'errors' | 'touchedFields'>,
  name: string,
  relatedFields?: RelatedField[],
) =>
  notFalsyArray<RelatedField>([name], relatedFields)
    .map(f =>
      typeof f === 'string'
        ? (name in touchedFields || f in touchedFields) && errors[f]
        : f.field
            .map(field => (f.ignoreTouched || name in touchedFields || field in touchedFields) && errors[field])
            .find(Boolean),
    )
    .find(error => !!error)
