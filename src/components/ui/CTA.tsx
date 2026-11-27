import { m, useScroll, useTransform } from 'motion/react'
import { Mail, Phone } from 'lucide-react'
import { useRef } from 'react'
import { site } from '../../data/site'
import { useCommon } from '../../i18n/copy'
import { media } from '../../lib'
import { Button } from './Button'
import { Reveal } from './Reveal'
import { SplitText } from './SplitText'
import s from './CTA.module.scss'

type Props = {
  /** Headline (SplitText markup: "\n", *accent*). Default: common.json → cta.title */
  title?: string
  /** Default: common.json → cta.lead */
  lead?: string
  /** Section id (anchor target) */
  id?: string
}

/** Closing call to action: a direct line to the director. */
export function CTA({ title, lead, id }: Props) {
  const t = useCommon().cta
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-12%', '12%'])

  return (
    <section ref={ref} className={s.cta} id={id}>
      <m.div className={s.bg} style={{ y }}>
        <img src={media('img/cta-bg.webp')} alt="" loading="lazy" decoding="async" />
      </m.div>
      <div className={s.shade} />

      <div className={s.inner}>
        <div className={s.copy}>
          <Reveal y={14}>
            <p className={s.eyebrow}>
              <span className={s.dot} /> {t.eyebrow}
            </p>
          </Reveal>
          <SplitText text={title ?? t.title} className={s.title} stagger={0.045} />
          <Reveal delay={0.15}>
            <p className={s.lead}>{lead ?? t.lead}</p>
          </Reveal>
          <Reveal delay={0.25} className={s.actions}>
            <Button page="contact">{t.primary}</Button>
            <Button href={site.phoneHref} variant="ghost" icon={<Phone size={16} />}>
              {site.phone}
            </Button>
          </Reveal>
        </div>

        <Reveal className={s.card} delay={0.2}>
          <div className={s.portrait}>
            <img src={media('img/zeiner.webp')} alt={t.portraitAlt} loading="lazy" decoding="async" />
          </div>
          <div className={s.cardBody}>
            <span className={s.role}>{t.role}</span>
            <strong>{site.director}</strong>
            <a href={`mailto:${site.directorEmail}`} className={s.mail}>
              <Mail size={15} /> {site.directorEmail}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
