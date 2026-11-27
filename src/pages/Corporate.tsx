// Reference implementation of a converted page: all copy in content/{cs,en}/corporate.json,
// images and structure here. Structure follows AIDA: attention (questions) → interest (what the video
// does for you) → desire (proof: work, references, transparent process, price) → action (CTA).
import cs from '../../content/cs/corporate.json'
import en from '../../content/en/corporate.json'
import { RichText } from '../components/Rich'
import { Button } from '../components/ui/Button'
import { CTA } from '../components/ui/CTA'
import { LogoCarousel } from '../components/ui/LogoCarousel'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { VideoPlayer } from '../components/ui/VideoPlayer'
import { site } from '../data/site'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import { Card, Timeline } from './blocks'
import c from './Corporate.module.scss'
import s from './Page.module.scss'

const copy = defineCopy(cs, en)

/** Category cards: image per key; labels come from `categories.items` in the content file. */
const categories = [
  { key: 'science', img: 'svc-science' },
  { key: 'technology', img: 'svc-veda' },
  { key: 'automotive', img: 'svc-automotive' },
  { key: 'industry', img: 'svc-prumysl' },
  { key: 'presentation', img: 'svc-prezentacni' },
  { key: 'corporate', img: 'svc-korporatni' },
  { key: 'product', img: 'svc-produktove' },
  { key: 'company', img: 'svc-firemniprezentace' },
  { key: 'interviews', img: 'svc-rozhovory' },
  { key: 'events', img: 'svc-konference' },
  { key: 'nonprofit', img: 'svc-neziskovky' },
  { key: 'social', img: 'svc-socialni-site' },
  { key: 'promo', img: 'svc-promo' },
] as const satisfies readonly { key: keyof typeof cs.categories.items; img: string }[]

const benefits = ['explain', 'everywhere', 'quality', 'languages'] as const

export function Corporate() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero
        title={t.hero.title}
        lead={t.hero.lead}
        video={media('video/clip-corporate.mp4')}
        image={media('img/svc-firemniprezentace.webp')}
      />

      {/* Attention: the visitor's own questions */}
      <section className={s.section} id="obsah" aria-labelledby="otazky">
        <div className="container">
          <SectionHead id="otazky" label={t.questions.label} title={t.questions.title} align="stack" />
          <ol className={c.questions}>
            {t.questions.items.map((q, i) => (
              <Reveal as="li" key={i} delay={i * 0.08}>
                <span className={c.qNum} aria-hidden>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p>{q}</p>
              </Reveal>
            ))}
          </ol>
          <Reveal className={c.answer}>
            <p>{t.questions.answer}</p>
          </Reveal>
        </div>
      </section>

      {/* Interest: what a presentation video does for them */}
      <section className={cx(s.section, s.tight)} aria-label={t.value.label}>
        <div className="container">
          <div className={s.intro}>
            <Reveal>
              <p className={c.eyebrow}>{t.value.label}</p>
              <h2 className={s.statement}>
                <RichText text={t.value.statement} />
              </h2>
            </Reveal>
            <Reveal className={s.body} delay={0.1}>
              <RichText text={t.value.body} block />
            </Reveal>
          </div>

          <div className={cx(s.grid2, c.benefits)}>
            {benefits.map((key, i) => (
              <Card key={key} index={String(i + 1).padStart(2, '0')} title={t.value.benefits[key].title} delay={(i % 2) * 0.08}>
                <p>{t.value.benefits[key].text}</p>
              </Card>
            ))}
          </div>

          <Reveal className={s.center}>
            <Button page="contact">{t.value.cta}</Button>
          </Reveal>
        </div>
      </section>

      <section className={cx(s.section, s.tight)}>
        <div className="container">
          <SectionHead label={t.categories.label} title={t.categories.title} intro={<p>{t.categories.intro}</p>} />
          <ul className={s.grid4}>
            {categories.map((cat, i) => (
              <Reveal as="li" key={cat.key} delay={(i % 4) * 0.06}>
                <div className={s.imgCard}>
                  <img src={media(`img/card/${cat.img}.webp`)} alt="" loading="lazy" decoding="async" />
                  <span>{t.categories.items[cat.key]}</span>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Desire: proof (work, references), a transparent process and a clear price model */}
      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <SectionHead label={t.showreel.label} title={t.showreel.title} intro={<p>{t.showreel.intro}</p>} />
          <Reveal>
            <VideoPlayer src={site.reelUrl} poster={media('video/reel-poster.webp')} title={t.showreel.playerTitle} meta={t.showreel.playerMeta} />
          </Reveal>
        </div>
      </section>

      <section className={cx(s.section, s.light)}>
        <div className="container">
          <SectionHead label={t.references.label} tone="light" title={t.references.title} intro={<p>{t.references.intro}</p>} />
        </div>
        <LogoCarousel />
      </section>

      <section className={s.section} id="postup">
        <div className="container">
          <SectionHead label={t.process.label} title={t.process.title} intro={<p>{t.process.intro}</p>} />
          <Timeline steps={t.process.steps.map((st) => ({ title: st.title, text: <RichText text={st.text} /> }))} />
        </div>
      </section>

      <section className={cx(s.section, s.alt)} id="otazky-a-odpovedi">
        <div className="container">
          <SectionHead label={t.faq.label} title={t.faq.title} />
          <div className={c.faq}>
            {t.faq.items.map((item, i) => (
              <Reveal key={i} className={c.faqItem} delay={(i % 2) * 0.08}>
                <h3>{item.q}</h3>
                <p>
                  <RichText text={item.a} />
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Action */}
      <CTA title={t.cta.title} lead={t.cta.lead} />
    </>
  )
}
