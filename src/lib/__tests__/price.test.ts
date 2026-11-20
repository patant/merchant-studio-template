import { describe, expect, it } from 'vitest'

import { formatPrice, formatPriceRange } from '../price'

/** Intl puts a no-break space between number and currency; a plain space reads better in the table. */
const plain = (text: string) => text.replace(/\s/g, ' ')

describe('formatPrice', () => {
  it.each([
    { minor: 19900, currency: 'SEK', locale: 'sv', want: '199,00 kr' },
    { minor: 1995, currency: 'EUR', locale: 'de', want: '19,95 €' },
    { minor: 1995, currency: 'EUR', locale: 'en', want: '€19.95' },
    { minor: 1500, currency: 'JPY', locale: 'en', want: '¥1,500' },
    // CLDR shows HUF without decimals; ISO 4217, which the API counts by, has 2.
    { minor: 100000, currency: 'HUF', locale: 'en', want: 'HUF 1,000.00' },
  ])('$minor $currency in $locale is $want', ({ minor, currency, locale, want }) => {
    expect(plain(formatPrice(minor, currency, locale))).toBe(want)
  })
})

describe('formatPriceRange', () => {
  it.each([
    { min: 19900, max: 19900, want: '199,00 kr' },
    { min: 19900, max: 24900, want: 'from 199,00 kr' },
  ])('$min to $max is $want', ({ min, max, want }) => {
    expect(plain(formatPriceRange({ min, max, currency: 'SEK' }, 'sv'))).toBe(want)
  })
})
