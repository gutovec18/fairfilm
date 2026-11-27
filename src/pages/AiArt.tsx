import { AnimatePresence, m } from 'motion/react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import cs from '../../content/cs/aiArt.json'
import en from '../../content/en/aiArt.json'
import { RichText } from '../components/Rich'
import { CTA } from '../components/ui/CTA'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { SectionHead } from '../components/ui/SectionHead'
import { defineCopy, useCopy } from '../i18n/copy'
import { EASE_OUT, media } from '../lib'
import s from './AiArt.module.scss'
import p from './Page.module.scss'

const copy = defineCopy(cs, en)

const works = [
  'd3d2a48', '97c140e', '3d2ae55', 'a2bdfd7', '365ee9f', 'e1922f9', '6399502', 'b5bf21a',
  '0b0723a', 'cce4067', 'a3112a6', 'bcf8c3d', '2c4ab85', 'ed96dae', '4b5c10f', 'c8e762d',
  '1cd34c1', 'f201912', '3000615', 'e43a299', '7c120df', 'b4d9e27', 'dd49335', '906088b',
  'b23abd7', '4760c18', 'e02016b', 'fefb054',
].map((id) => media(`ai/${id}.webp`))

export function AiArt() {
  const t = useCopy(copy)
  const [open, setOpen] = useState<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const num = (tpl: string, i: number) => tpl.replace('{n}', String(i + 1))

  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + works.length) % works.length)), [])

  // Keyed on open/closed only (not on the image index): stepping through works must not re-run the
  // focus handling, or focus jumps to "Close" after every "Next" and the next Enter closes the dialog.
  const isOpen = open !== null
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'Tab') {
        // keep focus inside the dialog
        const btns = Array.from(document.querySelectorAll<HTMLElement>('[data-lightbox] button'))
        if (!btns.length) return
        const first = btns[0]
        const last = btns[btns.length - 1]
        const active = document.activeElement
        if (!btns.includes(active as HTMLElement)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && active === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    const opener = openerRef.current
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = ''
      opener?.focus()
    }
  }, [isOpen, step])

  return (
    <>
      <PageHero
        title={t.hero.title}
        lead={t.hero.lead}
        video={media('video/clip-robot.mp4')}
        image={media('ai/d3d2a48.webp')}
      />

      <section className={p.section} id="obsah">
        <div className="container">
          <SectionHead
            label={t.gallery.label}
            title={t.gallery.title}
            intro={
              <p>
                <RichText text={t.gallery.intro} />
              </p>
            }
          />
          <div className={s.masonry}>
            {works.map((src, i) => (
              <Reveal key={src} delay={(i % 4) * 0.06} className={s.item}>
                <button
                  type="button"
                  onClick={(e) => {
                    openerRef.current = e.currentTarget
                    setOpen(i)
                  }}
                  aria-label={num(t.gallery.openWork, i)}
                >
                  <img src={src} alt={num(t.gallery.workAlt, i)} loading="lazy" decoding="async" />
                  <span>{String(i + 1).padStart(2, '0')}</span>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CTA title={t.cta.title} lead={t.cta.lead} />

      <AnimatePresence>
        {open !== null && (
          <m.div
            className={s.lightbox}
            role="dialog"
            aria-modal="true"
            aria-label={t.lightbox.label}
            data-lightbox
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
          >
            <AnimatePresence mode="wait">
              <m.img
                key={open}
                src={works[open]}
                alt={num(t.gallery.workAlt, open)}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
                onClick={(e) => e.stopPropagation()}
              />
            </AnimatePresence>
            <button ref={closeRef} type="button" className={s.close} onClick={() => setOpen(null)} aria-label={t.lightbox.close}>
              <X />
            </button>
            <button
              type="button"
              className={s.prev}
              onClick={(e) => {
                e.stopPropagation()
                step(-1)
              }}
              aria-label={t.lightbox.prev}
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              className={s.next}
              onClick={(e) => {
                e.stopPropagation()
                step(1)
              }}
              aria-label={t.lightbox.next}
            >
              <ChevronRight />
            </button>
            <span className={s.counter}>
              {String(open + 1).padStart(2, '0')} / {works.length}
            </span>
          </m.div>
        )}
      </AnimatePresence>
    </>
  )
}
