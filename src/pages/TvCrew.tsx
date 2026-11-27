import cs from '../../content/cs/tvCrew.json'
import en from '../../content/en/tvCrew.json'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { LogoCarousel } from '../components/ui/LogoCarousel'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import { Card, Checks, GearCard } from './blocks'
import s from './Page.module.scss'

const copy = defineCopy(cs, en)

const cameras = [
  { key: 'fs7', img: 'tvstab-2' },
  { key: 'z750', img: 'tvstab-1' },
] as const satisfies readonly { key: keyof typeof cs.cameras.items; img: string }[]

export function TvCrew() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero
        title={t.hero.title}
        lead={t.hero.lead}
        video={media('video/clip-interview.mp4')}
        image={media('img/svc-rozhovory.webp')}
      />

      <section className={s.section} id="obsah">
        <div className="container">
          <SectionHead label={t.cameras.label} title={t.cameras.title} />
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
                  delay={i * 0.08}
                />
              )
            })}
          </div>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <div className={s.grid2}>
            <Card index={t.crew.index} title={t.crew.title}>
              <p>{t.crew.text}</p>
            </Card>
            <Card index={t.sound.index} title={t.sound.title} delay={0.08}>
              <p>
                <RichText text={t.sound.text} />
              </p>
              <Checks items={t.sound.items} />
            </Card>
          </div>
        </div>
      </section>

      <section className={s.section}>
        <div className="container">
          <div className={s.split}>
            <div>
              <SectionHead label={t.extras.label} title={t.extras.title} align="stack" />
              <Reveal>
                <h3 className={s.h3}>{t.extras.priceTitle}</h3>
                <Checks items={t.extras.priceItems} />
              </Reveal>
            </div>
            <Reveal delay={0.1}>
              <Checks items={t.extras.items.map((it, i) => <RichText key={i} text={it} />)} />
            </Reveal>
          </div>
        </div>
      </section>

      <section className={cx(s.section, s.light)}>
        <div className="container">
          <SectionHead label={t.clients.label} tone="light" title={t.clients.title} align="stack" />
        </div>
        <LogoCarousel />
      </section>

      <CTA title={t.cta.title} lead={t.cta.lead} />
    </>
  )
}
