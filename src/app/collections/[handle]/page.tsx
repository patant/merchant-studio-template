import { notFound } from 'next/navigation'

import { ProductGrid } from '../../../components/product-grid'
import { catalog } from '../../../lib/catalog'
import { config } from '../../../lib/config'
import { firstParam } from '../../../lib/search-params'

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>
  searchParams: Promise<Record<string, string | string[]>>
}) {
  const { handle } = await params
  const after = firstParam((await searchParams).after)
  const [collection, page] = await Promise.all([
    catalog().getCollection(handle),
    catalog().listProducts({ collection: handle, after }),
  ])
  if (!collection || !page) notFound()
  return (
    <>
      <h1>{collection.title}</h1>
      {collection.descriptionHtml && (
        <div className="description" dangerouslySetInnerHTML={{ __html: collection.descriptionHtml }} />
      )}
      <ProductGrid page={page} locale={config().LOCALE} path={`/collections/${handle}`} />
    </>
  )
}
