import cs from '../../content/cs/academy.json'
import en from '../../content/en/academy.json'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { site } from '../data/site'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import s from './Page.module.scss'
import a from './Academy.module.scss'

const copy = defineCopy(cs, en)

/** Workshops: image per key; all texts come from `workshops.items` in the content file. */
const workshops = [
  { key: 'camera', img: 'img/akademie-head.webp' },
  { key: 'story', img: 'img/workshop-pribeh.webp' },
  { key: 'photo', img: 'img/workshop-foto.webp' },
  { key: 'improv', img: 'img/workshop-improvizace.webp' },
  { key: 'meditation', img: 'img/workshop-meditace.webp' },
] as const satisfies readonly { key: keyof typeof cs.workshops.items; img: string }[]

export function Academy() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero title={t.hero.title} lead={t.hero.lead} image={media('img/svc-socialni-site.webp')} />

      <section className={s.section} id="obsah">
        <div className="container">
          <div className={a.bio}>
            <Reveal className={a.portrait}>
              <img src={media('img/zeiner.webp')} alt={t.bio.portraitAlt} loading="lazy" decoding="async" />
              <span>{t.bio.badge}</span>
            </Reveal>
            <div>
              <SectionHead label={t.bio.label} title={t.bio.title} align="stack" />
              <Reveal className={s.body}>
                <RichText text={t.bio.body} block />
              </Reveal>
            </div>
          </div>

          <Reveal className={s.quote} delay={0.1}>
            <blockquote style={{ margin: '6rem 0 0' }}>
              {t.bio.quote}
              <footer>{site.director}</footer>
            </blockquote>
          </Reveal>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <SectionHead
            label={t.workshops.label}
            title={t.workshops.title}
            intro={
              <p>
                <RichText text={t.workshops.intro} />
              </p>
            }
          />
          <div className={a.list}>
            {workshops.map((w, i) => {
              const item = t.workshops.items[w.key]
              return (
                <Reveal key={w.key} delay={0.05}>
                  <article className={a.ws}>
                    <div className={a.wsImg}>
                      <img src={media(w.img)} alt={item.title} loading="lazy" decoding="async" />
                    </div>
                    <div className={a.wsBody}>
                      <span className={a.wsIdx}>{String(i + 1).padStart(2, '0')}</span>
                      <h3>{item.title}</h3>
                      <p className={a.wsSub}>{item.sub}</p>
                      <p>{item.text}</p>
                    </div>
                    <div className={a.wsPrice}>
                      <strong>{item.price}</strong>
                      <span>{item.note}</span>
                    </div>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      <CTA title={t.cta.title} lead={t.cta.lead} />
    </>
  )
}
