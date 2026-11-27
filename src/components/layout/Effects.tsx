import { m } from 'motion/react'
import { EASE_CINE } from '../../lib'
import s from './Effects.module.scss'

/** Page-transition shutter: covers on exit, uncovers on enter. */
export function Shutter({ skipEnter = false }: { skipEnter?: boolean }) {
  return (
    <>
      <m.div
        className={s.shutter}
        initial={skipEnter ? false : { scaleY: 1, transformOrigin: '50% 0%' }}
        animate={{ scaleY: 0, transformOrigin: '50% 0%', transition: { duration: 0.8, ease: EASE_CINE, delay: 0.1 } }}
        exit={{ scaleY: 1, transformOrigin: '50% 100%', transition: { duration: 0.55, ease: EASE_CINE } }}
        aria-hidden
      />
      <m.div
        className={s.shutterLine}
        initial={skipEnter ? false : { scaleX: 1 }}
        animate={{ scaleX: 0, transition: { duration: 0.6, ease: EASE_CINE } }}
        exit={{ scaleX: 1, transition: { duration: 0.45, ease: EASE_CINE } }}
        aria-hidden
      />
    </>
  )
}
