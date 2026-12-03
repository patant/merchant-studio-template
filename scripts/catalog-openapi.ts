// Keeps catalog-api/openapi.json, the copy of the Catalog API contract, in step with the API at CATALOG_URL.
// `fetch` writes the copy; `check` exits 1 when the copy differs from what the API serves.
import { readFile, writeFile } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'

const copyPath = 'catalog-api/openapi.json'
const mode = process.argv[2]
const base = process.env.CATALOG_URL?.replace(/\/+$/, '')

if (mode !== 'fetch' && mode !== 'check') throw new Error('Usage: catalog-openapi.ts fetch|check')
if (!base) throw new Error('Set CATALOG_URL, like https://<Merchant Studio host> (in .env.local or the environment).')

const url = `${base}/catalog/v1/openapi.json`
const response = await fetch(url)
if (!response.ok) throw new Error(`${url} answered ${String(response.status)}`)
const served: unknown = await response.json()

if (mode === 'fetch') {
  await writeFile(copyPath, `${JSON.stringify(served, null, 2)}\n`)
  console.log(`Wrote ${copyPath} from ${url}`)
} else if (isDeepStrictEqual(served, JSON.parse(await readFile(copyPath, 'utf8')))) {
  console.log(`${copyPath} matches ${url}`)
} else {
  console.error(`${copyPath} differs from ${url}. Run \`pnpm catalog:fetch\` and commit the result.`)
  process.exitCode = 1
}
