import cs from '../../content/cs/studio.json'
import en from '../../content/en/studio.json'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { site } from '../data/site'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import { Card, Checks, GearCard } from './blocks'
import s from './Page.module.scss'

const copy = defineCopy(cs, en)

/** Equipment packages: image per key; all texts come from `gear.items` in the content file. */
const gear = [
  { key: 'red', img: 'img/studio-2.webp' },
  { key: 'alexa', img: 'img/studio-3.webp' },
  { key: 'fs7', img: 'img/studio-4.webp' },
] as const satisfies readonly { key: keyof typeof cs.gear.items; img: string }[]

export function Studio() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero title={t.hero.title} lead={t.hero.lead} image={media('img/studio-green.webp')} />

      <section className={s.section} id="obsah">
        <div className="container">
          <div className={s.facts}>
            {t.facts.map((f, i) => (
              <Reveal key={f.value} delay={i * 0.08}>
                <strong>{f.value}</strong>
                <span>{f.label}</span>
              </Reveal>
            ))}
          </div>

          <div className={cx(s.intro)} style={{ marginTop: '4rem' }}>
            <Reveal className={s.statement}>
              <RichText text={t.intro.statement} />
            </Reveal>
            <Reveal className={s.body} delay={0.1}>
              <RichText text={t.intro.body} block />
            </Reveal>
          </div>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <SectionHead
            label={t.gear.label}
            title={t.gear.title}
            intro={
              <p>
                <RichText text={t.gear.intro} />
              </p>
            }
          />
          <div className={s.grid3}>
            {gear.map((g, i) => {
              const item = t.gear.items[g.key]
              return (
                <GearCard
                  key={g.key}
                  image={media(g.img)}
                  tag={item.tag}
                  title={item.title}
                  text={item.text}
                  specs={item.specs.map((sp): [string, string] => [sp.k, sp.v])}
                  price={item.price}
                  delay={i * 0.08}
                />
              )
            })}
          </div>
          <p className={s.note}>
            <RichText text={t.gear.sound} />
          </p>
        </div>
      </section>

      <section className={s.section}>
        <div className="container">
          <SectionHead label={t.benefits.label} title={t.benefits.title} />
          <div className={s.grid3}>
            {(['keying', 'tech', 'facilities'] as const).map((key, i) => (
              <Card key={key} index={t.benefits[key].index} title={t.benefits[key].title} delay={i * 0.08}>
                <Checks items={t.benefits[key].items} />
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <div className={s.split}>
            <Reveal className={s.mediaFrame}>
              <img src={media('stills/still-07.webp')} alt={t.analog.imageAlt} loading="lazy" decoding="async" />
            </Reveal>
            <div>
              <SectionHead label={t.analog.label} title={t.analog.title} align="stack" />
              <Reveal className={s.body}>
                <RichText text={t.analog.body} block />
                <address style={{ fontStyle: 'normal' }}>
                  <strong>
                    {site.studio.label}, {site.studio.lines.join(', ')}
                  </strong>
                </address>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <CTA title={t.cta.title} lead={t.cta.lead} />
    </>
  )
}
