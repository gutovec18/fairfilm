import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { openConsentSettings } from '../../analytics/track'
import { site } from '../../data/site'
import { useCommon } from '../../i18n/copy'
import { useRoute } from '../../i18n/locale'
import { LOCALES, routePath } from '../../i18n/pages'
import { media } from '../../lib'
import { mainNav, productionPages } from '../../nav'
import { PageLink } from '../PageLink'
import { Reveal } from '../ui/Reveal'
import s from './Footer.module.scss'

/** Build year in the static HTML, visitor's year after hydration (they differ only around New Year). */
const YEAR = new Date().getFullYear()

export function Footer() {
  const t = useCommon()
  const route = useRoute()
  const other = LOCALES.find((l) => l !== route.locale)!

  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <Reveal className={s.brand}>
          <img src={media('brand/fairfilm-logo.png')} alt="Fairfilm" width={750} height={172} loading="lazy" decoding="async" />
          <p>
            {t.claim}. {t.footer.about}
          </p>
          <a href={site.international} target="_blank" rel="noopener noreferrer" className={s.intl}>
            {t.footer.international} <ArrowUpRight size={14} aria-hidden />
          </a>
        </Reveal>

        <Reveal className={s.col} delay={0.05}>
          <h2>{t.footer.contactHeading}</h2>
          <address className={s.address}>
            <a href={site.phoneHref} className={s.strong}>
              {site.phone}
            </a>
            <a href={`mailto:${site.email}`} className={s.strong}>
              {site.email}
            </a>
            <a href={`mailto:${site.directorEmail}`}>
              {t.footer.directorLabel}: {site.directorEmail}
            </a>
          </address>
        </Reveal>

        <Reveal className={s.col} delay={0.1}>
          <h2>{t.footer.studioHeading}</h2>
          <address className={s.address}>
            <span>{site.studio.label}</span>
            {site.studio.lines.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </address>
          <h2 className={s.mt}>{t.footer.billingHeading}</h2>
          <address className={s.address}>
            {site.billing.lines.map((l) => (
              <span key={l}>{l}</span>
            ))}
            <span>{t.footer.vatPayer}</span>
          </address>
        </Reveal>

        <Reveal className={s.col} delay={0.15}>
          <h2 id="footer-nav">{t.footer.navHeading}</h2>
          <nav aria-labelledby="footer-nav" className={s.nav}>
            <ul>
              {mainNav.map((id) => (
                <li key={id}>
                  <PageLink to={id}>{t.pages[id].label}</PageLink>
                  {id === 'production' && (
                    <ul className={s.sub}>
                      {productionPages.map((p) => (
                        <li key={p}>
                          <PageLink to={p}>{t.pages[p].label}</PageLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              <li className={s.langItem}>
                <Link to={routePath(route, other)} lang={other} hrefLang={other} aria-label={t.language.otherLabel}>
                  {t.language.other}
                </Link>
              </li>
            </ul>
          </nav>
        </Reveal>
      </div>

      <div className={s.legal}>
        <p>
          {t.footer.copyright} <b>FAIR</b>
          <b className="accent">FILM</b> {t.footer.trademark} ©&nbsp;{site.copyrightSince}–
          <span suppressHydrationWarning>{YEAR}</span> Mgr. Jiří Zeiner. {t.footer.rights}
        </p>
        {site.analytics.ga4MeasurementId && (
          <button type="button" className={s.consent} onClick={openConsentSettings} data-noscript="hide">
            {t.footer.cookieSettings}
          </button>
        )}
        <a
          href="#main"
          className={s.top}
          onClick={(e) => {
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
            // keyboard users continue from the top of the content, not from the footer
            document.getElementById('main')?.focus({ preventScroll: true })
          }}
        >
          {t.footer.toTop} <ArrowUp size={14} aria-hidden />
        </a>
      </div>
    </footer>
  )
}
