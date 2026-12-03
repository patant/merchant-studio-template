import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

// Prettier owns formatting (`pnpm lint` runs `prettier --check`); Next's configs have no style rules that clash.
const config = [
  { ignores: ['.next/', 'next-env.d.ts', 'src/lib/catalog-openapi.ts'] },
  ...nextCoreWebVitals,
  ...nextTypescript,
]

export default config
