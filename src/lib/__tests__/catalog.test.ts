import { afterEach, describe, expect, it, vi } from 'vitest'

import { CatalogError, createCatalog } from '../catalog'
import type { Config } from '../config'

const settings: Config = {
  CATALOG_URL: 'https://studio.example.com',
  MERCHANT_ID: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
  STOREFRONT_KEY: 'sfk_test',
  LOCALE: 'sv',
  STORE_GROUP_ID: 'nordics',
  COUNTRY_CODE: 'SE',
}

const card = {
  id: 'p1',
  handle: 'blue-shirt',
  title: 'Blue shirt',
  vendor: 'Acme',
  image: { id: 'i1', width: 800, height: 800, alt: null, widths: [400], urls: { '400': 'https://cdn/400.webp' } },
  price: { currency: 'SEK', min: 19900, max: 24900, compareAtMax: null },
  inStock: true,
}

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
      body: { products: [card], next: null },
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
      body: { collection: { handle: 'summer', title: 'Summer', descriptionHtml: null } },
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

  it('reads a product', async () => {
    const product = {
      id: 'p1',
      handle: 'blue-shirt',
      title: 'Blue shirt',
      descriptionHtml: '<p>Soft</p>',
      vendor: null,
      market: { storeGroupId: 'nordics', countryCode: 'SE', currency: 'SEK', taxIncluded: true },
      options: [{ name: 'Size', values: [{ value: 'M', label: 'M' }] }],
      images: [],
      variants: [{ id: 'v1', options: ['M'], price: { amount: 19900, compareAt: null }, inStock: true }],
    }
    const fetchMock = answer(200, { product })
    const found = await createCatalog(settings).getProduct('blue-shirt')
    expect(sent(fetchMock).url).toBe(
      `https://studio.example.com/catalog/v1/${settings.MERCHANT_ID}/products/blue-shirt?storeGroupId=nordics&countryCode=SE&locale=sv`,
    )
    expect(found?.variants[0]?.price?.amount).toBe(19900)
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

  it('refuses an answer of the wrong shape', async () => {
    answer(200, { products: [{ ...card, price: { min: '199' } }], next: null })
    await expect(createCatalog(settings).listProducts()).rejects.toThrow()
  })
})
