import type { AnchorHTMLAttributes, ReactNode, Ref } from 'react'
import { Link } from 'react-router-dom'
import { usePageHref, useRoute } from '../i18n/locale'
import type { Locale, PageId } from '../i18n/pages'
import { cx } from '../lib'

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  /** Page id from content/pages.json */
  to: PageId
  /** Optional in-page anchor, without "#" */
  hash?: string
  /** Link to the page in another language (defaults to the current one) */
  locale?: Locale
  /** Extra class while this page is the current page (also sets aria-current="page") */
  activeClassName?: string
  children: ReactNode
  ref?: Ref<HTMLAnchorElement>
}

/** Internal link by page id. Resolves the URL from content/pages.json for the current locale. */
export function PageLink({ to, hash, locale, activeClassName, className, children, ...rest }: Props) {
  const route = useRoute()
  const href = usePageHref()(to, hash, locale)
  const active = route.id === to && (!locale || locale === route.locale) && !hash
  return (
    <Link
      to={href}
      className={cx(className, active && activeClassName) || undefined}
      aria-current={active ? 'page' : undefined}
      hrefLang={locale && locale !== route.locale ? locale : undefined}
      {...rest}
    >
      {children}
    </Link>
  )
}
