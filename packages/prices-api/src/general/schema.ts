import { z } from 'zod/v4'

export const getSanctionedAddressesResponse = z.array(z.string())
