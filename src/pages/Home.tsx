import { m, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react'
import { ArrowUpRight, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import cs from '../../content/cs/home.json'
import en from '../../content/en/home.json'
import { PageLink } from '../components/PageLink'
import { Button } from '../components/ui/Button'
import { CTA } from '../components/ui/CTA'
import { LogoCarousel } from '../components/ui/LogoCarousel'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { SplitText } from '../components/ui/SplitText'
import { VideoPlayer } from '../components/ui/VideoPlayer'
import { site } from '../data/site'
import { useCommon, defineCopy, useCopy } from '../i18n/copy'
import { useRoute } from '../i18n/locale'
import type { PageId } from '../i18n/pages'
import { useVideoInView } from '../hooks/useVideoInView'
import { EASE_OUT, cx, media } from '../lib'
import { productionPages } from '../nav'
import s from './Home.module.scss'

const copy = defineCopy(cs, en)

export function Home() {
  return (
    <>
      <Hero />
      <Technique />
      <Showreel />
      <Process />
      <Services />
      <Clients />
      <Divisions />
      <CTA />
    </>
  )
}

/* ------------------------------------------------------------------ */

function Hero() {
  const t = useCopy(copy).hero
  const common = useCommon()
  const ref = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  // null = automatic (plays unless reduced motion / Save-Data); true/false = the visitor's choice via the toggle
  const [choice, setChoice] = useState<boolean | null>(null)
  useVideoInView(video, choice)
  // Reflects the real state of the video (it may have been started by the early script in index.html)
  const [playing, setPlaying] = useState(true)
  useEffect(() => {
    const v = video.current
    // oxlint-disable-next-line react/set-state-in-effect
    if (v) setPlaying(!v.paused)
  }, [])
  const togglePlay = () => {
    const v = video.current
    if (!v) return
    const next = v.paused
    setChoice(next)
    if (next) void v.play().catch(() => {})
    else v.pause()
  }
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.18])
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '-30%'])
  const fade = useTransform(scrollYProgress, [0, 0.6], [1, 0])

  const show = (delay: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE_OUT, delay },
    'data-noscript': 'show',
  })

  return (
    <section ref={ref} className={s.hero}>
      <m.div className={s.heroMedia} style={{ scale, y }}>
        {/* No autoPlay attribute: started by the early script in index.html (data-autoplay) unless reduced motion / Save-Data */}
        <video
          ref={video}
          data-autoplay
          muted
          loop
          playsInline
          preload="none"
          poster={media('video/hero-poster.webp')}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          {/* MP4 first: Safari loops H.264 reliably, while its WebM looping is flaky */}
          <source src={media('video/hero.mp4')} type="video/mp4" />
          <source src={media('video/hero.webm')} type="video/webm" />
        </video>
      </m.div>
      <div className={s.heroShade} />

      {/* Letterbox bars open on load */}
      <m.div
        className={cx(s.letterbox, s.lbTop)}
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0.28 }}
        transition={{ duration: 1.6, ease: [0.7, 0, 0.2, 1], delay: 0.1 }}
        data-noscript="hide"
      />
      <m.div
        className={cx(s.letterbox, s.lbBottom)}
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0.28 }}
        transition={{ duration: 1.6, ease: [0.7, 0, 0.2, 1], delay: 0.1 }}
        data-noscript="hide"
      />

      <m.div className={s.heroInner} style={{ y: contentY, opacity: fade }}>
        <m.p className={s.heroEyebrow} {...show(0.05)}>
          {t.eyebrow}
        </m.p>
        <SplitText as="h1" text={t.title} className={s.heroTitle} trigger delay={0.08} stagger={0.06} />
        <m.div className={s.heroActions} {...show(0.3)}>
          <Button href="#showreel">{t.showreel}</Button>
          <Button page="contact" variant="ghost">
            {t.consult}
          </Button>
        </m.div>
      </m.div>

      <button
        type="button"
        className={s.heroToggle}
        onClick={togglePlay}
        aria-label={playing ? common.backgroundVideo.pause : common.backgroundVideo.play}
        title={playing ? common.backgroundVideo.pause : common.backgroundVideo.play}
        data-noscript="hide"
      >
        {playing ? <Pause size={13} fill="currentColor" aria-hidden /> : <Play size={13} fill="currentColor" aria-hidden />}
      </button>
    </section>
  )
}

/* ------------------------------------------------------------------ */

const techniqueItems = ['camera', 'optics', 'onSet'] as const

/** Our equipment: the four captions of the former 3D camera, on two stills. */
function Technique() {
  const t = useCopy(copy).technique
  return (
    <section className={s.tech} aria-labelledby="technika">
      <div className="container">
        <SectionHead id="technika" label={t.label} title={t.title} />

        <div className={s.techGrid}>
          <Reveal className={s.techFigure}>
            <img
              src={media('img/camera-alexa-960.webp')}
              srcSet={`${media('img/camera-alexa-960.webp')} 960w, ${media('img/camera-alexa-1920.webp')} 1920w`}
              sizes="(min-width: 1440px) 760px, (min-width: 1100px) 53vw, 100vw"
              width={1920}
              height={1080}
              alt={t.imageAlt}
              loading="lazy"
              decoding="async"
            />
          </Reveal>

          <ol className={s.techList}>
            {techniqueItems.map((key, i) => {
              const item = t.items[key]
              return (
                <Reveal as="li" key={key} delay={i * 0.08}>
                  <p className={s.capIdx}>
                    {String(i + 1).padStart(2, '0')} <i aria-hidden /> {item.kicker}
                  </p>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </Reveal>
              )
            })}
          </ol>
        </div>

        <Reveal className={s.rolling}>
          <img
            src={media('img/kamera-jede-960.webp')}
            srcSet={`${media('img/kamera-jede-960.webp')} 960w, ${media('img/kamera-jede-1920.webp')} 1920w`}
            sizes="(min-width: 1440px) 1340px, 100vw"
            width={1920}
            height={1081}
            alt={t.action.imageAlt}
            loading="lazy"
            decoding="async"
          />
          <div className={s.rollingBody}>
            <p className={s.capIdx}>
              04 <i aria-hidden /> {t.action.kicker}
            </p>
            <h3>{t.action.title}</h3>
            <p>{t.action.text}</p>
            <Button page="filmCrew">{t.action.link}</Button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

function Showreel() {
  const t = useCopy(copy).showreel
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] })
  const scale = useTransform(scrollYProgress, [0, 1], [0.84, 1])

  return (
    <section ref={ref} className={s.showreel} id="showreel">
      <div className="container">
        <SectionHead label={t.label} title={t.title} intro={<p>{t.intro}</p>} link={{ page: 'production', label: t.link }} />
        <m.div style={{ scale }} className={s.reelWrap}>
          <VideoPlayer src={site.reelUrl} poster={media('video/reel-poster.webp')} title={t.playerTitle} />
        </m.div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

const processSteps = ['consult', 'concept', 'production', 'impact'] as const

function Process() {
  const t = useCopy(copy).process
  return (
    <section className={s.process}>
      <div className="container">
        <SectionHead label={t.label} title={t.title} link={{ page: 'corporate', hash: 'postup', label: t.link }} />
        <ol className={s.steps}>
          {processSteps.map((key, i) => (
            <Reveal as="li" key={key} className={s.step} delay={i * 0.1}>
              <span className={s.stepNum}>{String(i + 1).padStart(2, '0')}</span>
              <h3>{t.steps[key].title}</h3>
              <p>{t.steps[key].text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

const services = [
  { key: 'spot', page: 'commercials', clip: 'spot' },
  { key: 'corporate', page: 'corporate', clip: 'corporate' },
  { key: 'film', page: 'production', clip: 'film' },
  { key: 'science', page: 'corporate', clip: 'science' },
  { key: 'interview', page: 'videoProduction', clip: 'interview' },
  { key: 'aiArt', page: 'aiArt', clip: 'robot' },
] as const satisfies readonly { key: keyof typeof cs.services.items; page: PageId; clip: string }[]

function Services() {
  const t = useCopy(copy).services
  const [active, setActive] = useState<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const videos = useRef<(HTMLVideoElement | null)[]>([])
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 180, damping: 22 })
  const sy = useSpring(y, { stiffness: 180, damping: 22 })

  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return
      if (i === active) v.play().catch(() => {})
      else v.pause()
    })
  }, [active])

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = listRef.current?.getBoundingClientRect()
    if (!r) return
    x.set(e.clientX - r.left)
    y.set(e.clientY - r.top)
  }

  return (
    <section className={s.services}>
      <div className="container">
        <SectionHead label={t.label} title={t.title} />
        <div ref={listRef} className={s.svcWrap} onPointerMove={onMove} onPointerLeave={() => setActive(null)}>
          <ul className={s.svcList}>
            {services.map((svc, i) => (
              <Reveal as="li" key={svc.key} delay={i * 0.05}>
                <PageLink
                  to={svc.page}
                  className={cx(s.svcRow, active !== null && active !== i && s.svcDim)}
                  onPointerEnter={() => setActive(i)}
                >
                  <span className={s.svcTitle}>{t.items[svc.key].title}</span>
                  <span className={s.svcNote}>{t.items[svc.key].note}</span>
                  <ArrowUpRight className={s.svcArrow} size={28} aria-hidden />
                </PageLink>
              </Reveal>
            ))}
          </ul>

          <m.div
            className={s.preview}
            style={{ x: sx, y: sy }}
            animate={{ opacity: active === null ? 0 : 1, scale: active === null ? 0.6 : 1 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            aria-hidden
            data-noscript="hide"
          >
            {services.map((svc, i) => (
              <video
                key={svc.clip}
                ref={(el) => {
                  videos.current[i] = el
                }}
                src={media(`video/clip-${svc.clip}.mp4`)}
                muted
                loop
                playsInline
                preload="none"
                className={cx(s.previewVid, active === i && s.previewOn)}
              />
            ))}
          </m.div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

function Clients() {
  const t = useCopy(copy).clients
  return (
    <section className={s.clients}>
      <div className="container">
        <SectionHead label={t.label} tone="light" title={t.title} link={{ page: 'production', label: t.link }} />
      </div>
      <LogoCarousel />
    </section>
  )
}

/* ------------------------------------------------------------------ */

const divisionImages: Record<(typeof productionPages)[number], string> = {
  videoProduction: 'img/svc-korporatni.webp',
  aiArt: 'ai/d3d2a48.webp',
  studio: 'img/studio-green.webp',
  filmCrew: 'stills/still-01.webp',
  tvCrew: 'img/svc-rozhovory.webp',
  soundCrew: 'stills/still-02.webp',
  academy: 'img/svc-socialni-site.webp',
}

/** Grid of all production divisions (also used on the Production page). */
export function Divisions() {
  const t = useCopy(copy).divisions
  const common = useCommon()
  const route = useRoute()
  return (
    <section className={s.divisions}>
      <div className="container">
        <SectionHead
          label={t.label}
          title={t.title}
          link={route.id === 'production' ? undefined : { page: 'production', label: t.link }}
        />
        <div className={s.divGrid}>
          {productionPages.map((id, i) => (
            <Reveal key={id} delay={(i % 3) * 0.08} className={cx(s.divCell, (i === 0 || i === productionPages.length - 1) && s.divWide)}>
              <PageLink to={id} className={s.divCard}>
                <img src={media(divisionImages[id])} alt="" loading="lazy" decoding="async" />
                <span className={s.divShade} />
                <span className={s.divBody}>
                  <strong>{common.pages[id].label}</strong>
                  <small>{common.pages[id].note}</small>
                </span>
                <span className={s.divArrow}>
                  <ArrowUpRight size={20} aria-hidden />
                </span>
              </PageLink>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
