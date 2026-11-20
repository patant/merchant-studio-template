/**
 * The Catalog API counts minor units by ISO 4217, as Brink does. Intl uses CLDR, which shows these currencies without
 * decimals, so 100000 HUF minor units would read as 100 000 Ft, not 1 000 Ft. Same table as Merchant Studio's web app.
 */
const isoDigits: Record<string, number> = {
  AFN: 2,
  ALL: 2,
  COP: 2,
  HUF: 2,
  IDR: 2,
  IQD: 3,
  IRR: 2,
  KPW: 2,
  LAK: 2,
  LBP: 2,
  MGA: 2,
  MMK: 2,
  PKR: 2,
  SLL: 2,
  SOS: 2,
  STD: 2,
  SYP: 2,
  YER: 2,
}

/** An amount in minor units (öre, cents) as the shop shows it: 19900 SEK is 199,00 kr, 1500 JPY is ¥1,500. */
export function formatPrice(minor: number, currency: string, locale: string): string {
  const digits =
    isoDigits[currency] ??
    new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ??
    2
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(minor / 10 ** digits)
}

/** A card's price: "from" the lowest when the variants cost different amounts. */
export function formatPriceRange(price: { min: number; max: number; currency: string }, locale: string): string {
  const lowest = formatPrice(price.min, price.currency, locale)
  return price.min === price.max ? lowest : `from ${lowest}`
}
