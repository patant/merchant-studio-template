import { config, type Config } from './config'
import type { components } from './catalog-openapi'

// Reply types come from catalog-api/openapi.json, the copy of the Catalog API contract (`pnpm catalog:fetch`).
// Replies are not checked at run time: a field the API adds passes through.
type Schemas = components['schemas']

/** The option roles this storefront knows. The API may add more; the client turns a role it doesn't know into null. */
export const knownOptionRoles = ['color', 'size', 'material', 'pattern'] as const
export type OptionRole = (typeof knownOptionRoles)[number]

export type CatalogImage = Schemas['CatalogImage']
export type ProductCard = Schemas['CatalogCard']
export type ProductOption = Omit<Schemas['CatalogOption'], 'role'> & { role: OptionRole | null }
export type Product = Omit<Schemas['CatalogProduct'], 'options'> & { options: ProductOption[] }
export type Collection = Schemas['CatalogCollection']
export type ProductPage = Schemas['ProductListReply']
export type CollectionPage = Schemas['CollectionListReply']

function knownRole(role: string | null): OptionRole | null {
  return knownOptionRoles.find((known) => known === role) ?? null
}

/** The Catalog API answered with an error other than 404. Holds only the status: the body is not shown. */
export class CatalogError extends Error {
  override name = 'CatalogError'
  constructor(readonly status: number) {
    super(`The Catalog API answered ${String(status)}`)
  }
}

/** A client for one merchant's Catalog API. Answers that are not found are null, so a page can call notFound(). */
export function createCatalog(settings: Config) {
  const market = { storeGroupId: settings.STORE_GROUP_ID, countryCode: settings.COUNTRY_CODE, locale: settings.LOCALE }
  const base = `${settings.CATALOG_URL}/catalog/v1/${settings.MERCHANT_ID}`

  async function get<T>(path: string, query: Record<string, string | undefined>) {
    const url = new URL(`${base}${path}`)
    for (const [name, value] of Object.entries(query)) if (value !== undefined) url.searchParams.set(name, value)
    // No cache: the preview shows a change as soon as the Catalog API has it.
    const response = await fetch(url, { headers: { 'x-storefront-key': settings.STOREFRONT_KEY }, cache: 'no-store' })
    if (response.status === 404) return null
    if (!response.ok) throw new CatalogError(response.status)
    return (await response.json()) as T
  }

  return {
    /** Listed products, newest first, or a collection's products in its order. */
    listProducts: (options: { collection?: string; after?: string } = {}) =>
      get<ProductPage>('/products', { ...market, ...options }),
    getProduct: async (handle: string): Promise<Product | null> => {
      const reply = await get<Schemas['ProductReply']>(`/products/${encodeURIComponent(handle)}`, market)
      if (!reply) return null
      const { product } = reply
      return { ...product, options: product.options.map((option) => ({ ...option, role: knownRole(option.role) })) }
    },
    listCollections: (options: { after?: string } = {}) =>
      get<CollectionPage>('/collections', { locale: market.locale, ...options }),
    getCollection: async (handle: string) =>
      (await get<Schemas['CollectionReply']>(`/collections/${encodeURIComponent(handle)}`, { locale: market.locale }))
        ?.collection ?? null,
  }
}

export type Catalog = ReturnType<typeof createCatalog>

let cached: Catalog | undefined

/** The client for the merchant in the server's config. */
export function catalog(): Catalog {
  cached ??= createCatalog(config())
  return cached
}
