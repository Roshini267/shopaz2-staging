import {
  fulfillReservedStock,
  releaseReservedStock,
  reserveVariantStock,
} from './inventory.service.js'

export { fulfillReservedStock, reserveVariantStock }

export async function releaseVariantSafe(args) {
  return releaseReservedStock(args)
}
