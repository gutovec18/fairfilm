import type { ReactNode } from 'react'
import type { PageId } from '../../i18n/pages'
import { cx } from '../../lib'
import { Button } from './Button'
import { Reveal } from './Reveal'
import { SplitText } from './SplitText'
import s from './SectionHead.module.scss'

type Props = {
  label: string
  title: string
  intro?: ReactNode
  /** Link to the detail page for this section (shown under the intro) */
  link?: { page: PageId; hash?: string; label: string }
  align?: 'split' | 'stack'
  tone?: 'dark' | 'light'
  className?: string
  /** id for the heading (e.g. for aria-labelledby on the section) */
  id?: string
}

/** Small label + masked headline (h2) + optional intro paragraph and detail link. */
export function SectionHead({ label, title, intro, link, align = 'split', tone = 'dark', className, id }: Props) {
  return (
    <header className={cx(s.head, s[align], s[tone], className)}>
      <div id={id}>
        <Reveal y={16}>
          <p className={s.eyebrow}>{label}</p>
        </Reveal>
        <SplitText text={title} className={s.title} />
      </div>
      {(intro || link) && (
        <Reveal className={s.intro} delay={0.2}>
          {intro}
          {link && (
            <div className={s.link}>
              <Button page={link.page} hash={link.hash} variant={tone === 'light' ? 'dark' : 'ghost'}>
                {link.label}
              </Button>
            </div>
          )}
        </Reveal>
      )}
    </header>
  )
}
