import { AnimatePresence, m, useMotionValueEvent, useScroll } from 'motion/react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { site } from '../../data/site'
import { useCommon } from '../../i18n/copy'
import { useRoute } from '../../i18n/locale'
import { LOCALES, routePath } from '../../i18n/pages'
import { useVideoInView } from '../../hooks/useVideoInView'
import { EASE_CINE, EASE_OUT, cx, media } from '../../lib'
import { mainNav, productionPages } from '../../nav'
import { PageLink } from '../PageLink'
import { Button } from '../ui/Button'
import s from './Header.module.scss'

export function Header() {
  const { pathname } = useLocation()
  const t = useCommon()
  const isProduction = (id: string) => id === 'production' || (productionPages as readonly string[]).includes(id)
  const route = useRoute()
  const [menuOpen, setMenuOpen] = useState(false)
  const [megaOpen, setMegaOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (v) => {
    const prev = scrollY.getPrevious() ?? 0
    const nextScrolled = v > 40
    const nextHidden = v > prev && v > 240
    if (nextScrolled !== scrolled) setScrolled(nextScrolled)
    if (nextHidden !== hidden) setHidden(nextHidden)
  })

  // Close any open menu when the route changes
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setMenuOpen(false)
    setMegaOpen(false)
  }, [pathname])

  // Mobile menu open: lock the page scroll, make the page behind it inert (no tabbing into it),
  // Escape closes it and returns focus to the burger.
  const burgerRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    const root = document.documentElement
    root.style.overflow = 'hidden'
    const behind = Array.from(document.querySelectorAll<HTMLElement>('#main, #root footer'))
    behind.forEach((el) => (el.inert = true))
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMenuOpen(false)
      burgerRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = ''
      behind.forEach((el) => (el.inert = false))
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  // Mega menu by keyboard: the panel follows the "Produkce" link in the tab order (it opens on focus);
  // Escape closes it (focus back on the link), and it closes when focus leaves the header.
  const productionLink = useRef<HTMLAnchorElement>(null)
  const skipFocusOpen = useRef(false)
  const onHeaderKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Escape' || !megaOpen) return
    setMegaOpen(false)
    if (productionLink.current && productionLink.current !== document.activeElement) {
      skipFocusOpen.current = true
      productionLink.current.focus()
    }
  }
  const onHeaderBlur = (e: ReactFocusEvent<HTMLElement>) => {
    const header = e.currentTarget
    // a click on a non-focusable part of the open panel blurs too: keep it open while the pointer is over the header
    if (!header.contains(e.relatedTarget as Node | null) && !header.matches(':hover')) setMegaOpen(false)
  }

  return (
    <>
      <m.header
        className={cx(s.header, (scrolled || megaOpen) && s.solid)}
        animate={{ y: hidden && !menuOpen && !megaOpen ? '-110%' : '0%' }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
        onMouseLeave={() => setMegaOpen(false)}
        onKeyDown={onHeaderKeyDown}
        onBlur={onHeaderBlur}
      >
        <div className={s.bar}>
          <PageLink to="home" className={s.logo} aria-label={t.header.homeLabel} onFocus={() => setMegaOpen(false)}>
            <img src={media('brand/fairfilm-logo.png')} alt="Fairfilm" width={750} height={172} />
          </PageLink>

          <nav className={s.nav} aria-label={t.header.navLabel}>
            {mainNav.map((id) =>
              id === 'production' ? (
                <div
                  key={id}
                  className={s.hasMega}
                  onMouseEnter={() => setMegaOpen(true)}
                  onFocus={() => {
                    if (skipFocusOpen.current) skipFocusOpen.current = false
                    else setMegaOpen(true)
                  }}
                >
                  <PageLink
                    ref={productionLink}
                    to={id}
                    className={cx(s.link, isProduction(route.id) && s.active)}
                    aria-expanded={megaOpen}
                    aria-controls={megaOpen ? 'mega-menu' : undefined}
                  >
                    {t.pages[id].label}
                    <ChevronDown size={14} className={cx(s.chev, megaOpen && s.chevOpen)} />
                  </PageLink>
                  {/* Rendered here (not after the bar) so it comes right after "Produkce" in the tab order;
                      positioned against the header, so it looks the same. */}
                  <AnimatePresence>{megaOpen && <MegaPanel />}</AnimatePresence>
                </div>
              ) : (
                <PageLink key={id} to={id} className={s.link} activeClassName={s.active} onMouseEnter={() => setMegaOpen(false)} onFocus={() => setMegaOpen(false)}>
                  {t.pages[id].label}
                </PageLink>
              ),
            )}
          </nav>

          <div className={s.right}>
            <LanguageSwitch className={s.lang} />
            <Button page="contact" className={s.cta}>
              {t.header.cta}
            </Button>
            <button
              type="button"
              ref={burgerRef}
              className={cx(s.burger, menuOpen && s.burgerOpen)}
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t.header.closeMenu : t.header.openMenu}
            >
              <span />
              <span />
            </button>
          </div>
        </div>

      </m.header>

      <AnimatePresence>{menuOpen && <MobileMenu />}</AnimatePresence>
    </>
  )
}

/** Produkce mega menu panel (desktop). Rendered inside the "Produkce" nav item, positioned against the header. */
function MegaPanel() {
  const t = useCommon()
  const videoRef = useRef<HTMLVideoElement>(null)
  useVideoInView(videoRef)
  return (
    <m.div
      id="mega-menu"
      className={s.mega}
      initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
      exit={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: 0.5, ease: EASE_CINE }}
    >
      <div className={s.megaInner}>
        <ul className={s.megaList}>
          {productionPages.map((id, i) => (
            <m.li
              key={id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + i * 0.04, duration: 0.6, ease: EASE_OUT }}
            >
              <PageLink to={id} className={s.megaLink} activeClassName={s.active}>
                <span className={s.megaIdx}>{String(i + 1).padStart(2, '0')}</span>
                <span className={s.megaLabel}>{t.pages[id].label}</span>
                <span className={s.megaNote}>{t.pages[id].note}</span>
                <ArrowUpRight size={18} className={s.megaArrow} />
              </PageLink>
            </m.li>
          ))}
        </ul>
        <PageLink to="production" className={s.megaFeature}>
          {/* no autoPlay: useVideoInView plays it unless reduced motion / Save-Data (then the first frame shows) */}
          <video ref={videoRef} src={media('video/clip-film.mp4')} muted loop playsInline preload="metadata" />
          <span>
            <small>{t.header.megaKicker}</small>
            {t.header.megaTitle}
          </span>
        </PageLink>
      </div>
    </m.div>
  )
}

/** Link to the current page in the other language. */
function LanguageSwitch({ className }: { className?: string }) {
  const route = useRoute()
  const t = useCommon()
  const other = LOCALES.find((l) => l !== route.locale)!
  return (
    <Link to={routePath(route, other)} className={className} lang={other} hrefLang={other} aria-label={t.language.otherLabel}>
      {t.language.otherShort}
    </Link>
  )
}

function MobileMenu() {
  const t = useCommon()
  const links = [
    { id: 'home' as const, sub: false },
    ...mainNav.map((id) => ({ id, sub: false })),
    ...productionPages.map((id) => ({ id, sub: true })),
  ]
  return (
    <m.div
      id="mobile-menu"
      className={s.mobile}
      initial={{ clipPath: 'inset(0 0 100% 0)' }}
      animate={{ clipPath: 'inset(0 0 0% 0)' }}
      exit={{ clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: 0.7, ease: EASE_CINE }}
    >
      <nav className={s.mobileNav} aria-label={t.header.mobileNavLabel}>
        {links.map((l, i) => (
          <m.div
            key={l.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 + i * 0.035, duration: 0.7, ease: EASE_OUT }}
          >
            <PageLink to={l.id} className={l.sub ? s.mobileSub : s.mobileLink} activeClassName={s.active}>
              {t.pages[l.id].label}
            </PageLink>
          </m.div>
        ))}
      </nav>
      <m.div
        className={s.mobileFoot}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        <a href={site.phoneHref}>{site.phone}</a>
        <a href={`mailto:${site.email}`}>{site.email}</a>
        <LanguageSwitch className={s.mobileLang} />
      </m.div>
    </m.div>
  )
}
