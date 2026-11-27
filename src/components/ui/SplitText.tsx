import { m, type Variants } from 'motion/react'
import { EASE_OUT, cx } from '../../lib'
import s from './SplitText.module.scss'

type Tag = 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div'

type Props = {
  /** Use "\n" for hard line breaks. Wrap a word or phrase in *asterisks* to accent it. */
  text: string
  as?: Tag
  className?: string
  delay?: number
  stagger?: number
  /** "view" animates when scrolled into view; a boolean drives it manually (e.g. after the intro). */
  trigger?: 'view' | boolean
}

const word: Variants = {
  hidden: { y: '110%', rotate: 4 },
  show: { y: '0%', rotate: 0, transition: { duration: 1.05, ease: EASE_OUT } },
}

type Part = { text: string; accent: boolean }

/**
 * Splits into lines of words (on plain spaces only, so non-breaking spaces from the Czech typography
 * keep "v Praze" together). *Asterisks* may wrap a word, part of a word ("*vás*.") or a phrase spanning
 * several words / lines.
 */
function parse(text: string): Part[][][] {
  let on = false
  return text.split('\n').map((line) =>
    line
      .split(' ')
      .filter(Boolean)
      .map((raw) => {
        const parts: Part[] = []
        raw.split('*').forEach((chunk, i) => {
          if (i > 0) on = !on
          if (chunk) parts.push({ text: chunk, accent: on })
        })
        return parts
      }),
  )
}

/** Masked word-by-word reveal: the main headline animation across the site. */
export function SplitText({ text, as = 'h2', className, delay = 0, stagger = 0.06, trigger = 'view' }: Props) {
  const Comp = m[as]
  const lines = parse(text)
  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: stagger, delayChildren: delay } },
  }
  const viewProps =
    trigger === 'view'
      ? { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '0px 0px -10% 0px' } }
      : { initial: 'hidden', animate: trigger ? 'show' : 'hidden' }

  // Each word carries a trailing real space (collapsed at the end of its inline-block, so the layout is
  // unchanged): the heading's text content stays "Videa, která pracují…" for search engines and copy/paste.
  return (
    <Comp className={cx(s.root, className)} variants={container} aria-label={text.replace(/\*/g, '').replace(/\n/g, ' ')} {...viewProps}>
      {lines.map((line, li) => (
        <span className={s.line} key={li} aria-hidden>
          {line.map((parts, wi) => (
            <span className={s.mask} key={wi}>
              <m.span className={s.word} variants={word} data-noscript="show">
                {parts.length === 1 && !parts[0].accent
                  ? parts[0].text
                  : parts.map((p, pi) => (
                      <span key={pi} className={p.accent ? s.accent : undefined}>
                        {p.text}
                      </span>
                    ))}
              </m.span>{' '}
            </span>
          ))}
        </span>
      ))}
    </Comp>
  )
}
