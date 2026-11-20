import './globals.css'

import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { catalog } from '../lib/catalog'
import { config } from '../lib/config'

// Every page reads the Catalog API when asked, never at build time: the build has no real config.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Shop' }

/** The language from the config; English while the config is broken, so the error page can still show. */
function language() {
  try {
    return config().LOCALE
  } catch {
    return 'en'
  }
}

/** The shop's collections as links. Empty when the catalog can't be read: the page shows that error. */
async function CollectionLinks() {
  try {
    const page = await catalog().listCollections()
    return (page?.collections ?? []).map((collection) => (
      <Link key={collection.handle} href={`/collections/${collection.handle}`}>
        {collection.title}
      </Link>
    ))
  } catch {
    return null
  }
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={language()}>
      <body>
        <header>
          <nav>
            <Link href="/" className="home">
              Shop
            </Link>
            <CollectionLinks />
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  )
}
