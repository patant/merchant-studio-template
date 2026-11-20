import Link from 'next/link'

import type { ProductCard as Card } from '../lib/catalog'
import { formatPriceRange } from '../lib/price'
import { CatalogImageView } from './catalog-image'

export function ProductCard({ product, locale }: { product: Card; locale: string }) {
  return (
    <Link href={`/products/${product.handle}`} className="card">
      <div className="card-image">
        {product.image && <CatalogImageView image={product.image} sizes="(max-width: 600px) 50vw, 25vw" alt="" />}
      </div>
      <h2>{product.title}</h2>
      {product.price && <p>{formatPriceRange(product.price, locale)}</p>}
      {!product.inStock && <p className="muted">Sold out</p>}
    </Link>
  )
}
