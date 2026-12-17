import * as lending from '../../src/lending'
import { endpointCase, runEndpointCases } from '../endpoint-cases'
import {
  endpointSeed,
  getCrvUsdMarketSeed,
  getLlamalendMarketSeed,
  getLlamalendOracleSeed,
  getLlamalendUserSeed,
  requestOptions,
} from '../seeds'

const crvUsdMarketSeed = endpointSeed(getCrvUsdMarketSeed)
const llamalendMarketSeed = endpointSeed(getLlamalendMarketSeed)
const llamalendOracleSeed = endpointSeed(getLlamalendOracleSeed)
const llamalendUserSeed = endpointSeed(getLlamalendUserSeed)

runEndpointCases('lending', [
  endpointCase('getLoanDistribution', 'crvusd', () =>
    lending.getLoanDistribution(
      'crvusd',
      crvUsdMarketSeed().blockchainId,
      crvUsdMarketSeed().controller,
      requestOptions,
    ),
  ),
  endpointCase('getLoanDistribution', 'lending', () =>
    lending.getLoanDistribution(
      'lending',
      llamalendMarketSeed().blockchainId,
      llamalendMarketSeed().controller,
      requestOptions,
    ),
  ),
  endpointCase('getOracle', 'crvusd', () =>
    lending.getOracle({ ...crvUsdMarketSeed(), endpoint: 'crvusd', interval: 1 }, requestOptions),
  ),
  endpointCase('getOracle', 'lending', () =>
    lending.getOracle({ ...llamalendOracleSeed(), endpoint: 'lending', interval: 1 }, requestOptions),
  ),
  endpointCase('getMarketCollateralEvents', 'crvusd', () =>
    lending.getMarketCollateralEvents({ ...crvUsdMarketSeed(), endpoint: 'crvusd' }, requestOptions),
  ),
  endpointCase('getMarketCollateralEvents', 'lending', () =>
    lending.getMarketCollateralEvents({ ...llamalendMarketSeed(), endpoint: 'lending' }, requestOptions),
  ),
  endpointCase('getMarketActivity', 'crvusd', () =>
    lending.getMarketActivity({ ...crvUsdMarketSeed(), endpoint: 'crvusd' }, requestOptions),
  ),
  endpointCase('getMarketActivity', 'lending', () =>
    lending.getMarketActivity({ ...llamalendMarketSeed(), endpoint: 'lending' }, requestOptions),
  ),
  endpointCase('getUserMarketCollateralEvents', () =>
    lending.getUserMarketCollateralEvents(
      llamalendUserSeed().user,
      llamalendUserSeed().blockchainId,
      llamalendUserSeed().controller,
      undefined,
      requestOptions,
    ),
  ),
  endpointCase('getRateCurve', () =>
    lending.getRateCurve(llamalendMarketSeed().blockchainId, llamalendMarketSeed().controller, requestOptions),
  ),
])
