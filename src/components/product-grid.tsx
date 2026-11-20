import Link from 'next/link'

import type { ProductPage } from '../lib/catalog'
import { ProductCard } from './product-card'

/** A page of products, with a link to the next page when there is one. */
export function ProductGrid({ page, locale, path }: { page: ProductPage; locale: string; path: string }) {
  if (page.products.length === 0) return <p className="muted">No products yet.</p>
  return (
    <>
      <div className="grid">
        {page.products.map((product) => (
          <ProductCard key={product.id} product={product} locale={locale} />
        ))}
      </div>
      {page.next && (
        <p className="more">
          <Link href={`${path}?after=${encodeURIComponent(page.next)}`}>More products</Link>
        </p>
      )}
    </>
  )
}
