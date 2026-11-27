import cs from '../../content/cs/filmCrew.json'
import en from '../../content/en/filmCrew.json'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import { Card, Checks, GearCard } from './blocks'
import s from './Page.module.scss'

const copy = defineCopy(cs, en)

const cameras = [
  { key: 'red', img: 'stab-red' },
  { key: 'alexa', img: 'stab-alexa' },
  { key: 'f55', img: 'stab-f55' },
  { key: 'fs7', img: 'stab-tv' },
] as const satisfies readonly { key: keyof typeof cs.cameras.items; img: string }[]

export function FilmCrew() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero
        title={t.hero.title}
        lead={t.hero.lead}
        image={media('stills/still-01.webp')}
        video={media('video/clip-pilot.mp4')}
      />

      <section className={s.section} id="obsah">
        <div className="container">
          <SectionHead label={t.cameras.label} title={t.cameras.title} intro={<p>{t.cameras.intro}</p>} />
          <div className={s.grid2}>
            {cameras.map((cam, i) => {
              const item = t.cameras.items[cam.key]
              return (
                <GearCard
                  key={cam.key}
                  image={media(`img/${cam.img}.webp`)}
                  tag={item.tag}
                  title={item.title}
                  text={item.text}
                  specs={item.specs.map((r) => [r.k, r.v])}
                  delay={(i % 2) * 0.08}
                />
              )
            })}
          </div>

          <Reveal className={s.split} delay={0.1}>
            <div style={{ marginTop: '1rem' }}>
              <Card index={t.arricam.index} title={t.arricam.title} featured badge={t.arricam.badge}>
                <p>{t.arricam.text}</p>
              </Card>
            </div>
            <div className={s.gearShot} style={{ borderRadius: 20, marginTop: '1rem' }}>
              <img src={media('img/stab-crew.webp')} alt={t.arricam.alt} loading="lazy" decoding="async" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <SectionHead label={t.setups.label} title={t.setups.title} intro={<p>{t.setups.intro}</p>} />
          <div className={s.grid3}>
            {t.setups.items.map((item, i) => (
              <Card
                key={item.index}
                index={item.index}
                title={item.title}
                featured={'badge' in item}
                badge={'badge' in item ? item.badge : undefined}
                delay={i * 0.08}
              >
                <p>
                  <RichText text={item.text} />
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className={s.section}>
        <div className="container">
          <div className={s.split}>
            <SectionHead label={t.extras.label} title={t.extras.title} align="stack" />
            <Reveal>
              <Checks items={t.extras.items.map((it, i) => <RichText key={i} text={it} />)} />
            </Reveal>
          </div>
        </div>
      </section>

      <CTA title={t.cta.title} lead={t.cta.lead} />
    </>
  )
}
