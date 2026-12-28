import type { ComponentType } from 'react'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import type { NumberFormatCategory } from '@primitives/number.utils'
import type { AllOrNone } from '@primitives/objects.utils'
import type { MutationStatus } from '@tanstack/react-query'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { PoolFormProps } from '@ui/features/pool-forms/pool-form.types'
import type { PoolDepositQuote, PoolTokenComputed, PoolTokenValues } from '@ui/features/pool-forms/pool-form.utils'
import type { QueryProp } from '@ui/features/queries/util'
import type { TokenOption } from '@ui/features/select-token/types'
import type { CreatePoolSection } from './constants'

export type CreatePoolTokenField = `token_${number}`
export type CreatePoolInitialPriceField = `initialPrice_${number}`
// EVM supplies decimals on selection. Stellar resolves them during liquidity validation.
type CreatePoolTokenDecimals = Record<`decimals_${number}`, number | undefined>
export type CreatePoolTokenFields = Record<CreatePoolTokenField, Address | undefined> &
  Record<`symbol_${number}`, string | undefined> &
  CreatePoolTokenDecimals &
  Record<`basePool_${number}`, BasePool | undefined> &
  Record<CreatePoolInitialPriceField, Decimal | undefined>

type PoolCoin = { address: Address; symbol?: string; decimals?: number }
type BasePool = { address: Address; coins: PoolCoin[] }

export type CreatePoolToken = PoolCoin & {
  /** The selected address is the LP token. The base pool has its own contract and underlying coins. */
  basePool?: BasePool
}
export type PoolType = 'stableswap' | 'cryptoswap' | 'fxswap'

export type StablePoolParameters = {
  amplification: Decimal | undefined
  fee: Decimal | undefined
  feeMultiplier: Decimal | undefined
  priceOracleAveragingWindow: Decimal | undefined
}

export type CryptoPoolParameters = {
  amplification: Decimal | undefined
  gamma: Decimal | undefined
  midFee: Decimal | undefined
  outFee: Decimal | undefined
  allowedExtraProfit: Decimal | undefined
  feeGamma: Decimal | undefined
  adjustmentStep: Decimal | undefined
  movingAverageHalfTime: Decimal | undefined
}

export type PoolParameters = StablePoolParameters & CryptoPoolParameters

export type CreatePoolInputs = PoolTokenValues &
  CreatePoolTokenFields &
  PoolParameters & {
    tokenCount: number
    poolType: PoolType | undefined
    preset: string
    poolName: string | undefined
    symbol: string | undefined
    addLiquidity: boolean
  }

export type CreatePoolComputed = PoolTokenComputed &
  CreatePoolTokenDecimals &
  AllOrNone<PoolDepositQuote> & { isTwoCryptoV31?: boolean }

export type CreatePoolFormValues = CreatePoolInputs & CreatePoolComputed

export type CreatePoolValidatedForm = ValidatedForm<CreatePoolInputs, object, CreatePoolComputed>

export type PoolParameterRanges = Record<'amplification' | 'fee', { min: number; max: number }>

type CreatePoolNetwork = { name: string; nativeCurrency: { symbol: string } }

export type PoolParameter = {
  name: keyof PoolParameters
  label: string
  format: NumberFormatCategory
  helperText: (values: CreatePoolInputs, ranges: PoolParameterRanges) => string
  unit?: string
  advanced?: boolean
  summaryLabel?: string
}

export type PoolPreset = { id: string; label: string; values: StablePoolParameters | CryptoPoolParameters }

export type PoolTypeOption = {
  id: PoolType
  disabled: boolean
  label: string
  description: string
  defaultPreset: string
  presets: PoolPreset[]
  parameters: PoolParameter[]
  requiresInitialPrices: boolean
  CurvePreview?: ComponentType<{
    amplification: Decimal | undefined
    gamma: Decimal | undefined
    initialPrices: (Decimal | undefined)[] | undefined
    tokenCount: number
    tokenSymbol: string | undefined
  }>
}

export type CreatePoolTokenOption = TokenOption & CreatePoolToken & { balance?: Decimal; tokenPrice?: number }

export type CreatePoolTokenSearchProps = {
  tokenSearch: string
  onTokenSearch: (search: string) => void
  tokenOptions: QueryProp<CreatePoolTokenOption[]>
  /** Omit these queries to hide their tabs. Empty or loading queries keep the tabs visible. */
  lpTokenOptions?: QueryProp<CreatePoolTokenOption[]>
  metapoolOptions?: QueryProp<(CreatePoolTokenOption & { basePool: BasePool })[]>
}

export type CreatePoolTokensProps = CreatePoolTokenSearchProps & {
  form: CreatePoolValidatedForm
  network: CreatePoolNetwork
  availability: QueryProp<number[]>
  blockchainId: string
  limits: PoolParameterRanges & { tokens: { min: number; max: number }; nameMaxBytes: number; symbolMaxBytes: number }
  inputsDisabled: boolean
  setTokens: (tokens: (CreatePoolToken | undefined)[]) => void
}

export type CreatePoolLiquidityProps = {
  form: CreatePoolValidatedForm
  maxAmounts: QueryProp<Decimal>[] | undefined
  totalDepositValueUsd: QueryProp<Decimal>
  inputsDisabled: boolean
  firstLiquidityInputOnly?: boolean
}

export type CreatePoolSummaryProps = Pick<PoolFormProps<CreatePoolFormValues>, 'error' | 'userAddress'> & {
  form: CreatePoolValidatedForm
  poolType: PoolTypeOption | undefined
  preset: PoolPreset | undefined
  network: CreatePoolNetwork
  blockchainId: string
  poolListUrl: string
  totalDepositValueUsd: QueryProp<Decimal>
  creationFee: QueryProp<Decimal>
  expectedLp: QueryProp<Decimal>
  created: { explorerUrl: string; depositUrl: string } | undefined
  wallet: PoolFormProps<CreatePoolFormValues>['wallet']
  isPending: boolean
  isLoading: boolean
  isFunded: boolean
  transactions: { label: string; status: MutationStatus }[]
}

export type CreatePoolFormProps = Pick<PoolFormProps<CreatePoolInputs>, 'onSubmit'> &
  CreatePoolTokensProps &
  CreatePoolLiquidityProps &
  Omit<CreatePoolSummaryProps, 'poolType' | 'preset'> & {
    poolTypes: readonly PoolTypeOption[]
    completed: Record<CreatePoolSection, boolean>
  }
