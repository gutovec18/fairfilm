import cs from '../../content/cs/production.json'
import en from '../../content/en/production.json'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { LogoCarousel } from '../components/ui/LogoCarousel'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { VideoPlayer } from '../components/ui/VideoPlayer'
import { site } from '../data/site'
import { defineCopy, useCopy } from '../i18n/copy'
import { cx, media } from '../lib'
import { Divisions } from './Home'
import s from './Page.module.scss'

const copy = defineCopy(cs, en)

export function Production() {
  const t = useCopy(copy)

  return (
    <>
      <PageHero
        title={t.hero.title}
        lead={<RichText text={t.hero.lead} />}
        video={media('video/clip-film.mp4')}
        image={media('video/hero-poster.webp')}
      />

      <section className={s.section} id="obsah">
        <div className="container">
          <SectionHead
            label={t.showreel.label}
            title={t.showreel.title}
            intro={
              <p>
                <RichText text={t.showreel.intro} />
              </p>
            }
          />
          <Reveal>
            <VideoPlayer
              src={site.reelUrl}
              poster={media('video/reel-poster.webp')}
              title={t.showreel.playerTitle}
              meta={t.showreel.playerMeta}
            />
          </Reveal>
        </div>
      </section>

      <section className={cx(s.section, s.alt)}>
        <div className="container">
          <div className={s.split}>
            <div>
              <SectionHead label={t.emo.label} title={t.emo.title} align="stack" intro={<p>{t.emo.intro}</p>} />
            </div>
            <Reveal delay={0.1}>
              <VideoPlayer
                src={site.trailerUrl}
                poster={media('video/emo-poster.webp')}
                title={t.emo.playerTitle}
                meta={t.emo.playerMeta}
                ringText={t.emo.ringText}
              />
            </Reveal>
          </div>
        </div>
      </section>

      <Divisions />

      <section className={cx(s.section, s.light)}>
        <div className="container">
          <SectionHead label={t.clients.label} tone="light" title={t.clients.title} />
        </div>
        <LogoCarousel />
      </section>

      <CTA />
    </>
  )
}
