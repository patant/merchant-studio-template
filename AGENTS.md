<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Product data and the Catalog API

- Before touching product data, read `catalog-api/openapi.json`: it is the Catalog API contract and says what each
  field means.
- Use the types exported by `src/lib/catalog.ts` (generated into `src/lib/catalog-openapi.ts`). Never hand-write a
  reply type, and never edit `catalog-api/openapi.json` or `src/lib/catalog-openapi.ts` by hand: run
  `pnpm catalog:fetch`.
- An option `role` the storefront doesn't know is null; handle null.
- Replies may gain fields at any time; don't rely on the absence of one.
