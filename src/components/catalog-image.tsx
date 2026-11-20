import type { CatalogImage } from '../lib/catalog'

/**
 * A plain <img> with a srcset from the Catalog API's widths. next/image would need the image host in next.config.ts,
 * and the host differs per environment.
 */
export function CatalogImageView({ image, sizes, alt }: { image: CatalogImage; sizes: string; alt: string }) {
  const widths = Object.keys(image.urls)
    .map(Number)
    .toSorted((a, b) => a - b)
  const smallest = widths[0]
  if (smallest === undefined) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.urls[String(smallest)]}
      srcSet={widths.map((width) => `${image.urls[String(width)]} ${String(width)}w`).join(', ')}
      sizes={sizes}
      width={image.width ?? undefined}
      height={image.height ?? undefined}
      alt={image.alt ?? alt}
      loading="lazy"
    />
  )
}
