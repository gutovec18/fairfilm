import { m, useScroll, useTransform } from 'motion/react'
import { useRef, type ReactNode } from 'react'
import { useCommon } from '../../i18n/copy'
import { useRoute } from '../../i18n/locale'
import type { PageId } from '../../i18n/pages'
import { EASE_OUT, cx } from '../../lib'
import { trailOf } from '../../nav'
import { useVideoInView } from '../../hooks/useVideoInView'
import { PageLink } from '../PageLink'
import { SplitText } from './SplitText'
import s from './PageHero.module.scss'

type Crumb = { label: string; page?: PageId }

type Props = {
  /** Breadcrumbs after "Fairfilm". Default: derived from the current page (src/nav.ts + common.json labels). */
  crumbs?: Crumb[]
  title: string
  lead?: ReactNode
  image?: string
  /** Alt text when the image is content (e.g. a client-supplied photo). Leave out for purely decorative backdrops. */
  imageAlt?: string
  video?: string
  children?: ReactNode
  size?: 'tall' | 'compact'
}

/** Sub-page opener: parallax media, breadcrumbs, masked headline (the page's single <h1>). */
export function PageHero({ crumbs, title, lead, image, imageAlt = '', video, children, size = 'tall' }: Props) {
  const route = useRoute()
  const t = useCommon()
  const ref = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  useVideoInView(videoRef)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '28%'])
  const scale = useTransform(scrollYProgress, [0, 1], [1.08, 1.22])
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  const trail: Crumb[] =
    crumbs ??
    (route.id === 'notFound' ? [{ label: t.notFound.label }] : trailOf(route.id).map((id) => ({ label: t.pages[id].label, page: id })))

  return (
    <section ref={ref} className={cx(s.hero, s[size])}>
      <m.div className={s.media} style={{ y, scale }}>
        {video ? (
          // No autoPlay attribute: started by the early script in index.html / useVideoInView, unless reduced motion or Save-Data
          <video ref={videoRef} src={video} poster={image} data-autoplay muted loop playsInline preload="none" />
        ) : (
          image && <img src={image} alt={imageAlt} />
        )}
      </m.div>
      <div className={s.shade} />

      <m.div className={s.inner} style={{ opacity: fade }}>
        <m.nav
          className={s.crumbs}
          aria-label={t.breadcrumbLabel}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.1 }}
          data-noscript="show"
        >
          <PageLink to="home">Fairfilm</PageLink>
          {trail.map((c, i) => (
            <span key={c.label}>
              <i>/</i>
              {c.page && i < trail.length - 1 ? (
                <PageLink to={c.page}>{c.label}</PageLink>
              ) : (
                <b aria-current={i === trail.length - 1 ? 'page' : undefined}>{c.label}</b>
              )}
            </span>
          ))}
        </m.nav>

        <SplitText as="h1" text={title} className={s.title} trigger delay={0.15} stagger={0.07} />

        {lead && (
          <m.div
            className={s.lead}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE_OUT, delay: 0.55 }}
            data-noscript="show"
          >
            {lead}
          </m.div>
        )}
        {children}
      </m.div>
    </section>
  )
}
