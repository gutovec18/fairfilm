import cs from '../../content/cs/videoProduction.json'
import en from '../../content/en/videoProduction.json'
import { PageLink } from '../components/PageLink'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { VideoPlayer } from '../components/ui/VideoPlayer'
import { site } from '../data/site'
import type { PageId } from '../i18n/pages'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import s from './Page.module.scss'

const copy = defineCopy(cs, en)

/** Format tags; some of them link to the page that covers that service. */
const tags = [
  { key: 'presentation' },
  { key: 'companyVideo' },
  { key: 'product' },
  { key: 'events' },
  { key: 'vr' },
  { key: 'videoPresentation', page: 'corporate' },
  { key: 'corporate', page: 'corporate' },
  { key: 'spots', page: 'commercials' },
  { key: 'interviews' },
] as const satisfies readonly { key: keyof typeof cs.formats.tags; page?: PageId }[]

const gallery = [
  { key: 'corporate', img: 'svc-korporatni' },
  { key: 'events', img: 'svc-konference' },
  { key: 'interviews', img: 'svc-rozhovory' },
  { key: 'product', img: 'svc-produktove' },
  { key: 'social', img: 'svc-socialni-site' },
  { key: 'promo', img: 'svc-promo' },
] as const satisfies readonly { key: keyof typeof cs.formats.gallery; img: string }[]

export function VideoProduction() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero
        title={t.hero.title}
        lead={<RichText text={t.hero.lead} />}
        video={media('video/clip-corporate.mp4')}
        image={media('img/svc-korporatni.webp')}
      />

      <section className={s.section} id="obsah">
        <div className="container">
          <div className={s.intro}>
            <Reveal>
              <h2 className={s.statement}>
                <RichText text={t.intro.statement} />
              </h2>
            </Reveal>
            <Reveal className={s.body} delay={0.1}>
              <RichText text={t.intro.body} block />
            </Reveal>
          </div>
          <ul className={s.tags}>
            {tags.map((tag, i) => (
              <Reveal as="li" key={tag.key} className={s.tag} delay={0.15 + (i % 5) * 0.05}>
                {'page' in tag ? <PageLink to={tag.page}>{t.formats.tags[tag.key]}</PageLink> : t.formats.tags[tag.key]}
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className={s.section}>
        <div className="container">
          <SectionHead label={t.formats.label} title={t.formats.title} />
          <ul className={s.grid3}>
            {gallery.map((g, i) => (
              <Reveal as="li" key={g.key} delay={(i % 3) * 0.08}>
                <div className={s.imgCard}>
                  <img src={media(`img/card/${g.img}.webp`)} alt="" loading="lazy" decoding="async" />
                  <span>{t.formats.gallery[g.key]}</span>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <SectionHead label={t.showreel.label} title={t.showreel.title} />
          <Reveal>
            <VideoPlayer src={site.reelUrl} poster={media('video/reel-poster.webp')} title={t.showreel.playerTitle} meta={t.showreel.playerMeta} />
          </Reveal>
        </div>
      </section>

      <CTA title={t.cta.title} />
    </>
  )
}
