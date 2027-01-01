import type { SlippageParams } from '@/llamalend/llamalend.types'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketQuery } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import { type FieldsOf } from '@ui/lib/validation/types'

export type CollateralFormValues = { userCollateral: Decimal | undefined }
export type CollateralCalculatedValues = { maxCollateral: Decimal }

export type CollateralQuery<T = IChainId> = UserMarketQuery<T> & { userCollateral: Decimal; maxCollateral?: Decimal }

export type CollateralHealthQuery<T = IChainId> = CollateralQuery<T> & { isFull: boolean }

export type CloseLoanQuery<T = IChainId> = UserMarketQuery<T> & SlippageParams

export type CollateralParams<T = IChainId> = FieldsOf<CollateralQuery<T>>
export type CollateralHealthParams<T = IChainId> = FieldsOf<CollateralHealthQuery<T>>
export type CloseLoanParams<T = IChainId> = FieldsOf<CloseLoanQuery<T>>
