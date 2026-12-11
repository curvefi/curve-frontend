import { useEffect } from 'react'
import { isAddress } from 'viem'
import { TokenId, TokenState } from '@/dex/components/PageCreatePool/types'
import { validateOracleFunction } from '@/dex/components/PageCreatePool/utils'
import { useOracleRate } from '@/dex/queries/create-pool/oracle-rate.query'
import { useStore } from '@/dex/store/useStore'
import { useTokenDecimals } from '@evm-ui/queries/token-decimals.query'

type UseOracleValidationParams = { chainId: number; token: TokenState; tokenId: TokenId }

/** This hook validates oracle configuration, syncs results to store, and returns them */
export const useOracleValidation = ({ chainId, token, tokenId }: UseOracleValidationParams) => {
  const updateOracleState = useStore(state => state.createPool.updateOracleState)

  const oracleAddress = token.oracle.address
  const oracleFunction = token.oracle.functionName

  const address = isAddress(oracleAddress) ? oracleAddress : undefined
  const enabled = address && validateOracleFunction(oracleFunction)

  const {
    data: rate,
    isFetching: isLoadingRate,
    isSuccess,
    error,
  } = useOracleRate({ chainId, oracleAddress: address, oracleMethod: oracleFunction }, enabled)
  const { data: decimals, isFetching: isLoadingDecimals } = useTokenDecimals(
    { chainId, tokenAddress: address },
    isSuccess && enabled,
  )
  const isLoading = isLoadingRate || isLoadingDecimals

  // Sync to store when query results change
  useEffect(() => {
    updateOracleState(tokenId, {
      address: oracleAddress,
      functionName: oracleFunction,
      isLoading,
      isSuccess,
      error,
      rate,
      decimals,
    })
  }, [tokenId, oracleAddress, oracleFunction, isLoading, isSuccess, error, rate, decimals, updateOracleState])

  return { isLoading, isSuccess, error, rate, decimals }
}
