// Czech typography rules applied automatically to every cs string from the content files.

const NBSP = '\u00A0'

// One-letter prepositions and conjunctions must not end a line: "v Praze", "a k nám".
// The lookbehind checks the original string, so chains like "a v Praze" are bound in one pass.
const SINGLE_LETTER = /(?<=^|[\s\u00A0(„"'“‚*[])([ksvzouaiKSVZOUAI]) (?=\S)/g
// Number + unit / counted word: "8 kroků", "12 kW", "1–2 týdny", "100 %".
const NUMBER_UNIT = /(\d) (?=[\p{L}%])/gu

export function czechTypography(text: string): string {
  return text.replace(SINGLE_LETTER, `$1${NBSP}`).replace(NUMBER_UNIT, `$1${NBSP}`)
}

/** Deep-applies `fn` to every string in a JSON-like value (returns a new value). */
export function mapStrings<T>(value: T, fn: (s: string) => string): T {
  if (typeof value === 'string') return fn(value) as T
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn)) as T
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) out[k] = mapStrings(v, fn)
    return out as T
  }
  return value
}
