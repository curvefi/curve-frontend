import { notFalsyArray } from '@primitives/objects.utils'
import type { FormControl } from './useFormValidation'

export type RelatedField<T extends string = string> = T | { field: T[]; ignoreTouched: boolean }

export const getFieldError = (
  { errors, touchedFields }: FormControl['formState'],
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
