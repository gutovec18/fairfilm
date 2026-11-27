import cs from '../../content/cs/soundCrew.json'
import en from '../../content/en/soundCrew.json'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import { Card, Checks } from './blocks'
import s from './Page.module.scss'

const copy = defineCopy(cs, en)

export function SoundCrew() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero title={t.hero.title} lead={t.hero.lead} image={media('stills/still-02.webp')} />

      <section className={s.section} id="obsah">
        <div className="container">
          <div className={s.split}>
            <Reveal className={s.gearShot} y={30}>
              <img src={media('img/zvukar.webp')} alt={t.intro.imageAlt} loading="lazy" decoding="async" />
            </Reveal>
            <div>
              <SectionHead label={t.intro.label} title={t.intro.title} align="stack" />
              <Reveal className={s.body}>
                <p>
                  <RichText text={t.intro.text} />
                </p>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <SectionHead label={t.setups.label} title={t.setups.title} intro={<p>{t.setups.intro}</p>} />
          <div className={s.grid2}>
            <Card index={t.setups.tv.index} title={t.setups.tv.title} price={t.setups.tv.price}>
              <Checks items={t.setups.tv.items} />
              <p>{t.setups.tv.note}</p>
            </Card>
            <Card
              index={t.setups.film.index}
              title={t.setups.film.title}
              featured
              badge={t.setups.film.badge}
              price={t.setups.film.price}
              delay={0.08}
            >
              <p>{t.setups.film.text}</p>
              <Checks items={t.setups.film.items} />
            </Card>
          </div>
          <p className={s.note}>{t.setups.note}</p>
        </div>
      </section>

      <CTA title={t.cta.title} lead={t.cta.lead} />
    </>
  )
}
