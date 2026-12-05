import { z } from 'zod'

const localHosts = ['localhost', 'host.docker.internal']

const configSchema = z.object({
  /**
   * https, or http on localhost for a Merchant Studio API on this machine, or on host.docker.internal from Merchant
   * Studio's agent VM in Docker.
   */
  CATALOG_URL: z
    .url()
    .refine(
      (value) => {
        const url = new URL(value)
        return url.protocol === 'https:' || (url.protocol === 'http:' && localHosts.includes(url.hostname))
      },
      { message: 'Use an https URL, or http://localhost or http://host.docker.internal for a local API.' },
    )
    .transform((value) => value.replace(/\/+$/, '')),
  MERCHANT_ID: z.uuid().refine((value) => value === value.toLowerCase(), { message: 'Use the id in lower case.' }),
  STOREFRONT_KEY: z.string().startsWith('sfk_', { message: 'Use the storefront key from the Store page.' }),
  LOCALE: z.string().regex(/^[a-z]{2,3}(-[A-Z]{2})?$/, 'Use a language code, like sv or en-GB.'),
  STORE_GROUP_ID: z.string().regex(/^[a-z0-9-]{1,50}$/, 'Use a store group id.'),
  COUNTRY_CODE: z.string().regex(/^[A-Z]{2}$/, 'Use a country code, like SE.'),
})

export type Config = z.infer<typeof configSchema>

/** Thrown when the environment is missing a variable or has a bad one; the error page explains it. */
export class ConfigError extends Error {
  override name = 'ConfigError'
}

/** The config from `env`, checked. The message names each bad variable, never its value (the key is a secret). */
export function parseConfig(env: Record<string, string | undefined>): Config {
  const parsed = configSchema.safeParse(env)
  if (parsed.success) return parsed.data
  const problems = parsed.error.issues.map((issue) => {
    const name = String(issue.path[0])
    return env[name] === undefined || env[name] === '' ? `${name} is missing` : `${name}: ${issue.message}`
  })
  throw new ConfigError(`Storefront config: ${problems.join('; ')}. See .env.example.`)
}

let cached: Config | undefined

/** The server's config, read once. */
export function config(): Config {
  cached ??= parseConfig(process.env)
  return cached
}
