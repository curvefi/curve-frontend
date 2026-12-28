import { skipWhen, test } from 'vest'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import type { Address } from '@primitives/address.utils'
import { toArray } from '@primitives/array.utils'
import type { Nullish } from '@primitives/objects.utils'
import { ExternalRouteProviders, type RouteProvider, RouteProviders } from '@primitives/router.utils'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { validateSlippage } from '@ui/lib/validation/slippage.validation'
import type { RoutesQuery } from './types'

const validateRouteProviders = ({
  router,
  isRequired,
}: {
  router: RouteProvider | readonly RouteProvider[] | Nullish
  isRequired: boolean
}) => {
  skipWhen(!isRequired && !router, () => {
    test('router', 'Router is required', () => {
      enforce(router).isTruthy()
    })
  })
  skipWhen(!router, () => {
    const routers = toArray(router)
    test('router', `Router must be one of ${RouteProviders.join(', ')}`, () => {
      enforce(routers).isArray().isNotEmpty()
      enforce(routers.length).isPositive().message(`At least one router must be provided.`)
      routers.forEach(r => enforce(RouteProviders.includes(r)).message(`${r} is not a valid router`).isTruthy())
    })
  })
}

const validateAddressList = ({
  addresses,
  fieldName,
}: {
  addresses: readonly Address[] | Nullish
  fieldName: string
}) =>
  skipWhen(!addresses, () => {
    test(fieldName, `${fieldName} must contain valid EVM addresses`, () => {
      enforce(addresses).isArray().isNotEmpty()
      addresses?.forEach(address => enforce(address).isEvmAddress())
    })
  })

export const routerApiValidation = createValidationSuite(
  ({
    chainId,
    tokenIn,
    tokenOut,
    amountIn,
    amountOut,
    blacklist,
    userAddress,
    zapAddress,
    controllerAddress,
    slippage,
    router,
  }: RoutesQuery) => {
    chainValidationGroup({ chainId })
    test('tokenIn', 'Invalid tokenIn address', () => {
      enforce(tokenIn).isEvmAddress()
    })
    test('tokenOut', 'Invalid tokenOut address', () => {
      enforce(tokenOut).isEvmAddress()
    })
    test('amount', 'Provide either amountIn or amountOut (not both)' + ` Got ${amountIn} and ${amountOut}`, () => {
      enforce(!!Number(amountIn) !== !!Number(amountOut)).isTruthy()
    })
    validateAddressList({ addresses: blacklist, fieldName: 'blacklist' })
    evmAddressValidationGroup({ evmAddress: userAddress, fieldName: 'userAddress', required: false })
    evmAddressValidationGroup({ evmAddress: zapAddress, fieldName: 'zapAddress', required: false })
    evmAddressValidationGroup({
      evmAddress: controllerAddress,
      fieldName: 'controllerAddress',
      // controller address is required because fees depend on the market
      required: ExternalRouteProviders.some(provider => toArray(router).includes(provider)),
    })
    validateSlippage({ slippage, required: false })
    validateRouteProviders({ router, isRequired: false })
  },
)
