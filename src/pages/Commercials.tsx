import { Clapperboard, Film, MonitorPlay, Smartphone, Tv, BriefcaseBusiness } from 'lucide-react'
import cs from '../../content/cs/commercials.json'
import en from '../../content/en/commercials.json'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { SplitText } from '../components/ui/SplitText'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import { Card, Checks, Timeline } from './blocks'
import s from './Page.module.scss'
import c from './Commercials.module.scss'

const copy = defineCopy(cs, en)

const channels = [
  { key: 'online', icon: Smartphone },
  { key: 'youtube', icon: BriefcaseBusiness },
  { key: 'tv', icon: Tv },
  { key: 'cinema', icon: Film },
  { key: 'screens', icon: MonitorPlay },
] as const satisfies readonly { key: keyof typeof cs.channels.items; icon: typeof Tv }[]

export function Commercials() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero title={t.hero.title} lead={t.hero.lead} image={media('img/spot-wolt-1920.webp')} imageAlt={t.hero.imageAlt} />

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
        </div>
      </section>

      {/* The client's on-set photo, shown in full (the hero crops it on narrow screens) */}
      <section className={cx(s.section, s.tight)}>
        <div className="container">
          <Reveal>
            <figure className={c.onSet}>
              <img
                src={media('img/spot-wolt-1920.webp')}
                srcSet={`${media('img/spot-wolt-960.webp')} 960w, ${media('img/spot-wolt-1920.webp')} 1920w`}
                sizes="(min-width: 1400px) 1320px, 94vw"
                width={1920}
                height={1081}
                alt={t.hero.imageAlt}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{t.onSet.caption}</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <section className={cx(s.section, s.tight)}>
        <div className="container">
          <div className={s.grid2}>
            <Card index={t.audience.label} title={t.audience.title}>
              <Checks items={t.audience.items} />
            </Card>
            <Card index={t.benefits.label} title={t.benefits.title} featured delay={0.08}>
              <Checks items={t.benefits.items} />
            </Card>
          </div>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <SectionHead label={t.process.label} title={t.process.title} intro={<p>{t.process.intro}</p>} />
          <Timeline steps={t.process.steps} />
        </div>
      </section>

      <section className={s.section}>
        <div className="container">
          <SectionHead label={t.channels.label} title={t.channels.title} intro={<p>{t.channels.intro}</p>} />
          <ul className={c.channels}>
            {channels.map(({ key, icon: Icon }, i) => (
              <Reveal as="li" key={key} delay={i * 0.06} className={c.channel}>
                <Icon size={30} strokeWidth={1.4} aria-hidden />
                <span>{t.channels.items[key]}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className={s.section}>
        <div className="container">
          <div className={s.split}>
            <div>
              <Reveal y={14}>
                <p className="eyebrow accent" style={{ marginBottom: '1.4rem' }}>
                  {t.why.label}
                </p>
              </Reveal>
              <SplitText text={t.why.title} className={c.big} />
            </div>
            <Reveal className={c.priceBox} delay={0.1}>
              <Clapperboard size={36} strokeWidth={1.3} aria-hidden />
              <h3>{t.why.priceTitle}</h3>
              <p>
                <RichText text={t.why.priceText} />
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <CTA title={t.cta.title} lead={t.cta.lead} />
    </>
  )
}
