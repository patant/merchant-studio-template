import { afterEach, describe, expect, it, vi } from 'vitest'

import contract from '../../../catalog-api/openapi.json'
import { CatalogError, createCatalog, knownOptionRoles } from '../catalog'
import type { components } from '../catalog-openapi'
import type { Config } from '../config'

type Schemas = components['schemas']

const settings: Config = {
  CATALOG_URL: 'https://studio.example.com',
  MERCHANT_ID: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
  STOREFRONT_KEY: 'sfk_test',
  LOCALE: 'sv',
  STORE_GROUP_ID: 'nordics',
  COUNTRY_CODE: 'SE',
}

// Fixtures satisfy the generated schemas, so a field changed in the copy of the contract fails typecheck here too.
const card = {
  id: 'p1',
  handle: 'blue-shirt',
  title: 'Blue shirt',
  vendor: 'Acme',
  productType: null,
  image: { id: 'i1', width: 800, height: 800, alt: null, widths: [400], urls: { '400': 'https://cdn/400.webp' } },
  price: { currency: 'SEK', min: 19900, max: 24900, compareAtMax: null },
  inStock: true,
} satisfies Schemas['CatalogCard']

const product = {
  format: 1,
  id: 'p1',
  handle: 'blue-shirt',
  listed: true,
  locale: 'sv',
  market: { storeGroupId: 'nordics', countryCode: 'SE', currency: 'SEK', taxIncluded: true },
  title: 'Blue shirt',
  descriptionHtml: '<p>Soft</p>',
  seoTitle: null,
  seoDescription: null,
  availabilityText: null,
  vendor: null,
  productType: null,
  tags: [],
  condition: 'new',
  availableAt: null,
  preorderUntil: null,
  safetyInfo: null,
  category: null,
  options: [
    { name: 'Size', role: 'size', values: [{ value: 'M', label: 'M', swatchHex: null, swatchImageId: null }] },
    { name: 'Fit', role: 'fit', values: [{ value: 'Slim', label: 'Slim', swatchHex: null, swatchImageId: null }] },
  ],
  images: [],
  variants: [
    {
      id: 'v1',
      position: 1,
      options: ['M', 'Slim'],
      sku: null,
      barcode: null,
      imageId: null,
      price: { amount: 19900, compareAt: null, reference: null },
      inStock: true,
      fields: {},
    },
  ],
  collections: [],
  fields: {},
} satisfies Schemas['CatalogProduct']

const collection = {
  id: 'c1',
  handle: 'summer',
  title: 'Summer',
  kind: 'manual',
  descriptionHtml: null,
  seoTitle: null,
  seoDescription: null,
  fields: {},
} satisfies Schemas['CatalogCollection']

/** Stubs fetch with one answer and returns the mock, to read what was sent. */
function answer(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => Response.json(body, { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function sent(fetchMock: ReturnType<typeof answer>) {
  const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit]
  return { url: url.toString(), init }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('catalog client', () => {
  it.each([
    {
      name: 'products with the market and locale',
      call: () => createCatalog(settings).listProducts(),
      body: { products: [card], next: null } satisfies Schemas['ProductListReply'],
      url: '/products?storeGroupId=nordics&countryCode=SE&locale=sv',
    },
    {
      name: "a collection's next page",
      call: () => createCatalog(settings).listProducts({ collection: 'summer', after: 'abc' }),
      body: { products: [], next: null },
      url: '/products?storeGroupId=nordics&countryCode=SE&locale=sv&collection=summer&after=abc',
    },
    {
      name: 'collections with the locale only',
      call: () => createCatalog(settings).listCollections(),
      body: { collections: [], next: null },
      url: '/collections?locale=sv',
    },
    {
      name: 'one collection',
      call: () => createCatalog(settings).getCollection('summer'),
      body: { collection } satisfies Schemas['CollectionReply'],
      url: '/collections/summer?locale=sv',
    },
  ])('asks for $name', async ({ call, body, url }) => {
    const fetchMock = answer(200, body)
    await call()
    const request = sent(fetchMock)
    expect(request.url).toBe(`https://studio.example.com/catalog/v1/${settings.MERCHANT_ID}${url}`)
    expect(request.init.headers).toEqual({ 'x-storefront-key': 'sfk_test' })
    expect(request.init.cache).toBe('no-store')
  })

  it('reads a product, with a role it does not know as null', async () => {
    const fetchMock = answer(200, { product } satisfies Schemas['ProductReply'])
    const found = await createCatalog(settings).getProduct('blue-shirt')
    expect(sent(fetchMock).url).toBe(
      `https://studio.example.com/catalog/v1/${settings.MERCHANT_ID}/products/blue-shirt?storeGroupId=nordics&countryCode=SE&locale=sv`,
    )
    expect(found).toEqual({
      ...product,
      options: [
        { ...product.options[0], role: 'size' },
        { ...product.options[1], role: null },
      ],
    })
  })

  it('knows the option roles in the contract', () => {
    expect(knownOptionRoles).toEqual(contract.components.schemas.CatalogOptionRole['x-extensible-enum'])
  })

  it('gives null for a 404', async () => {
    answer(404, { error: 'Not found' })
    expect(await createCatalog(settings).getProduct('gone')).toBeNull()
  })

  it.each([401, 429, 500])('throws the status only for a %i', async (status) => {
    answer(status, { error: 'Missing or wrong storefront key' })
    const error = await createCatalog(settings)
      .listProducts()
      .catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(CatalogError)
    expect((error as CatalogError).status).toBe(status)
    expect((error as Error).message).toBe(`The Catalog API answered ${String(status)}`)
  })
})
