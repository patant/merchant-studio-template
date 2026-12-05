import { describe, expect, it } from 'vitest'

import { ConfigError, parseConfig } from '../config'

const good = {
  CATALOG_URL: 'https://studio.example.com/',
  MERCHANT_ID: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
  STOREFRONT_KEY: 'sfk_secret',
  LOCALE: 'sv',
  STORE_GROUP_ID: 'nordics',
  COUNTRY_CODE: 'SE',
}

describe('parseConfig', () => {
  it('reads a good config and drops the trailing slash', () => {
    expect(parseConfig(good).CATALOG_URL).toBe('https://studio.example.com')
  })

  it.each([
    { name: 'localhost', url: 'http://localhost:3000' },
    { name: 'host.docker.internal', url: 'http://host.docker.internal:3000' },
  ])('takes http on $name', ({ url }) => {
    expect(parseConfig({ ...good, CATALOG_URL: url }).CATALOG_URL).toBe(url)
  })

  it.each([
    { name: 'a missing variable', env: { ...good, MERCHANT_ID: undefined }, want: 'MERCHANT_ID is missing' },
    { name: 'http to another host', env: { ...good, CATALOG_URL: 'http://studio.example.com' }, want: 'CATALOG_URL:' },
    { name: 'a key without its prefix', env: { ...good, STOREFRONT_KEY: 'secret' }, want: 'STOREFRONT_KEY:' },
  ])('refuses $name', ({ env, want }) => {
    expect(() => parseConfig(env)).toThrow(ConfigError)
    expect(() => parseConfig(env)).toThrow(want)
  })

  it('never puts the key in the message', () => {
    expect(() => parseConfig({ ...good, STOREFRONT_KEY: 'not-a-key' })).not.toThrow(/not-a-key/)
  })
})
