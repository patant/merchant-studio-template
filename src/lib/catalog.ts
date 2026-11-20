import { z } from 'zod'

import { config, type Config } from './config'

// Only the fields the pages use; the Catalog API sends more (docs/pim.md#catalog-api in merchant-studio).

const imageSchema = z.object({
  width: z.number().nullable(),
  height: z.number().nullable(),
  alt: z.string().nullable(),
  /** Image URL per width, like `{ "400": "https://..." }`. */
  urls: z.record(z.string(), z.string()),
})

const cardSchema = z.object({
  id: z.string(),
  handle: z.string(),
  title: z.string(),
  image: imageSchema.nullable(),
  price: z
    .object({ currency: z.string(), min: z.number(), max: z.number(), compareAtMax: z.number().nullable() })
    .nullable(),
  inStock: z.boolean(),
})

const productSchema = z.object({
  id: z.string(),
  handle: z.string(),
  title: z.string(),
  descriptionHtml: z.string().nullable(),
  vendor: z.string().nullable(),
  market: z.object({ currency: z.string() }),
  options: z.array(z.object({ name: z.string(), values: z.array(z.object({ value: z.string(), label: z.string() })) })),
  images: z.array(imageSchema),
  variants: z.array(
    z.object({
      id: z.string(),
      options: z.array(z.string()),
      price: z.object({ amount: z.number(), compareAt: z.number().nullable() }).nullable(),
      inStock: z.boolean(),
    }),
  ),
})

const collectionSchema = z.object({ handle: z.string(), title: z.string(), descriptionHtml: z.string().nullable() })

const productPageSchema = z.object({ products: z.array(cardSchema), next: z.string().nullable() })
const productAnswerSchema = z.object({ product: productSchema })
const collectionPageSchema = z.object({
  collections: z.array(z.object({ handle: z.string(), title: z.string() })),
  next: z.string().nullable(),
})
const collectionAnswerSchema = z.object({ collection: collectionSchema })

export type CatalogImage = z.infer<typeof imageSchema>
export type ProductCard = z.infer<typeof cardSchema>
export type Product = z.infer<typeof productSchema>
export type Collection = z.infer<typeof collectionSchema>
export type ProductPage = z.infer<typeof productPageSchema>
export type CollectionPage = z.infer<typeof collectionPageSchema>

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

  async function get<T>(path: string, query: Record<string, string | undefined>, schema: z.ZodType<T>) {
    const url = new URL(`${base}${path}`)
    for (const [name, value] of Object.entries(query)) if (value !== undefined) url.searchParams.set(name, value)
    // No cache: the preview shows a change as soon as the Catalog API has it.
    const response = await fetch(url, { headers: { 'x-storefront-key': settings.STOREFRONT_KEY }, cache: 'no-store' })
    if (response.status === 404) return null
    if (!response.ok) throw new CatalogError(response.status)
    return schema.parse(await response.json())
  }

  return {
    /** Listed products, newest first, or a collection's products in its order. */
    listProducts: (options: { collection?: string; after?: string } = {}) =>
      get('/products', { ...market, ...options }, productPageSchema),
    getProduct: async (handle: string) =>
      (await get(`/products/${encodeURIComponent(handle)}`, market, productAnswerSchema))?.product ?? null,
    listCollections: (options: { after?: string } = {}) =>
      get('/collections', { locale: market.locale, ...options }, collectionPageSchema),
    getCollection: async (handle: string) =>
      (await get(`/collections/${encodeURIComponent(handle)}`, { locale: market.locale }, collectionAnswerSchema))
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
