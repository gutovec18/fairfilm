// Localized copy from content/<locale>/*.json.
//
//   import cs from '../../content/cs/corporate.json'
//   import en from '../../content/en/corporate.json'
//   const copy = defineCopy(cs, en)          // compile error if en is missing a key that cs has
//   ...
//   const t = useCopy(copy)                  // inside a component: the current locale's copy
//
// Czech typography (non-breaking spaces) is applied to the cs tree once, at module load.
import csCommon from '../../content/cs/common.json'
import enCommon from '../../content/en/common.json'
import { useLocale } from './locale'
import type { Locale } from './pages'
import { czechTypography, mapStrings } from './typography'

export type Localized<T> = Record<Locale, T>

/**
 * Pairs the cs and en versions of one content file. `en` must have the same shape as `cs`
 * (same keys, same nesting), so a missing translation fails `tsc`, and therefore `npm run build`.
 */
export function defineCopy<T>(cs: T, en: NoInfer<T>): Localized<T> {
  return { cs: mapStrings(cs, czechTypography), en }
}

/** The copy for the locale of the page being rendered. */
export function useCopy<T>(copy: Localized<T>): T {
  return copy[useLocale()]
}

/** Shared UI strings: navigation, header, footer, CTA, aria labels, 404 page. */
export const common = defineCopy(csCommon, enCommon)
export type Common = typeof csCommon
export const useCommon = () => useCopy(common)
