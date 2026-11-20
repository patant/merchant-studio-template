import { ProductGrid } from '../components/product-grid'
import { catalog } from '../lib/catalog'
import { config } from '../lib/config'
import { firstParam } from '../lib/search-params'

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const after = firstParam((await searchParams).after)
  const page = await catalog().listProducts({ after })
  return (
    <>
      <h1>Products</h1>
      {page && <ProductGrid page={page} locale={config().LOCALE} path="/" />}
    </>
  )
}
