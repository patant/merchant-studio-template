/** The first value of a search param, which Next gives as a string, a list when repeated, or undefined. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}
