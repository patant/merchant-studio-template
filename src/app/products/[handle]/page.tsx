import { notFound } from 'next/navigation'

import { CatalogImageView } from '../../../components/catalog-image'
import { catalog } from '../../../lib/catalog'
import { config } from '../../../lib/config'
import { formatPrice } from '../../../lib/price'

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const product = await catalog().getProduct((await params).handle)
  if (!product) notFound()
  const { LOCALE: locale } = config()
  const { currency } = product.market
  return (
    <article className="product">
      <div className="product-images">
        {product.images.map((image, index) => (
          <CatalogImageView key={index} image={image} sizes="(max-width: 800px) 100vw, 50vw" alt={product.title} />
        ))}
      </div>
      <div>
        {product.vendor && <p className="muted">{product.vendor}</p>}
        <h1>{product.title}</h1>
        <ul className="variants">
          {product.variants.map((variant) => (
            <li key={variant.id}>
              <span>{variant.options.join(' / ') || 'Default'}</span>
              <span>
                {variant.price && formatPrice(variant.price.amount, currency, locale)}
                {variant.price?.compareAt != null && (
                  <s className="muted"> {formatPrice(variant.price.compareAt, currency, locale)}</s>
                )}
              </span>
              <span className={variant.inStock ? '' : 'muted'}>{variant.inStock ? 'In stock' : 'Sold out'}</span>
            </li>
          ))}
        </ul>
        {product.descriptionHtml && (
          // The merchant's own HTML, shown as written: Merchant Studio does not clean it.
          <div className="description" dangerouslySetInnerHTML={{ __html: product.descriptionHtml }} />
        )}
      </div>
    </article>
  )
}
