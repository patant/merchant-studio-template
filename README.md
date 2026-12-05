# Merchant Studio storefront template

A minimal Next.js storefront that shows one merchant's products from the Merchant Studio Catalog API: a product list,
product pages and collection pages. No cart or checkout yet.

Merchant Studio copies this repo for each merchant ("Use this template"), then the merchant installs the Merchant Studio
GitHub App on their copy. **Never install the Merchant Studio GitHub App on this template repo.**

## How it works

- Next.js App Router. Pages are server components that read the Catalog API when asked (`cache: 'no-store'`), so a
  change in Merchant Studio shows on the next page load. Nothing is fetched at build time.
- Config comes from server environment variables only; the storefront key never reaches the browser.
- `src/lib/catalog.ts` is the Catalog API client, `src/lib/config.ts` reads and checks the config, `src/lib/price.ts`
  formats prices (the API sends them in minor units: 19900 SEK is 199,00 kr).

## Config

Copy `.env.example` to `.env.local` and fill it in.

| Variable         | What                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `CATALOG_URL`    | Where the Catalog API is: `https://<Merchant Studio host>`, or `http://localhost:<port>` |
| `MERCHANT_ID`    | The merchant's id in Merchant Studio (lower case)                                        |
| `STOREFRONT_KEY` | The storefront key, from the Store page in Merchant Studio (`sfk_…`)                     |
| `LOCALE`         | The language the shop shows, like `sv` or `en`                                           |
| `STORE_GROUP_ID` | The store group whose prices the shop shows                                              |
| `COUNTRY_CODE`   | The country whose prices the shop shows, like `SE`                                       |

A missing or wrong variable, or a key the API refuses, shows an error page that says so (with the details in
`pnpm dev`).

## Run it

Node 24 and pnpm (the version in `package.json`).

```
pnpm install
pnpm dev            # http://localhost:3000
```

Against a Merchant Studio API on your own machine, which uses port 3000 itself, run `pnpm dev -p 3001` and set
`CATALOG_URL=http://localhost:3000`.
In Merchant Studio's agent VM running in Docker on your machine, the API is
`CATALOG_URL=http://host.docker.internal:3000`.

To see products, the merchant needs a storefront key (Store page), products with prices in the chosen store group
and country, and a finished catalog build.

## The Catalog API contract

- `catalog-api/openapi.json` is a copy of the Catalog API's OpenAPI file (`<CATALOG_URL>/catalog/v1/openapi.json`).
  It says what each field means. Read it as a reference at `<CATALOG_URL>/catalog/v1/docs`.
- `src/lib/catalog-openapi.ts` holds the types generated from the copy (by `openapi-typescript`); `src/lib/catalog.ts`
  exports them under short names. Replies are not checked at run time, so a field the API adds passes through.
- An option `role` the storefront doesn't know (see `knownOptionRoles`) reaches the pages as null.
- To update the copy and the types: `pnpm catalog:fetch` (reads `CATALOG_URL` from `.env.local`), then
  `pnpm typecheck` shows what a changed field breaks. Never edit either file by hand.
- CI checks that the types match the copy and, when the repo has a `CATALOG_URL` variable, that the copy matches what
  the API serves (`pnpm catalog:check`).

## Checks

```
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm catalog:check   # the copy of the contract matches the API at CATALOG_URL
```

CI runs the same on every pull request.

For Merchant Studio developers: how the contract is made and changed is in `docs/catalog-api.md` in the
merchant-studio repo.
