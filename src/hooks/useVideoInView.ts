import { useEffect, useRef, type RefObject } from 'react'
import { autoplayAllowed } from '../lib'

/**
 * Plays a muted, looping background video while it is on screen and pauses it off screen (saves decoding + GPU
 * work), and keeps looping videos looping.
 *
 * `play`: `null` (default) = automatic: plays only when `autoplayAllowed()` (no reduced motion / Save-Data);
 * `true` = the visitor pressed play (plays even with reduced motion); `false` = the visitor paused it.
 *
 * Background videos carry no `autoPlay` attribute (it would start them before any script could respect
 * reduced motion); prerendered ones are marked `data-autoplay` and started by the inline script in index.html.
 */
export function useVideoInView(ref: RefObject<HTMLVideoElement | null>, play: boolean | null = null) {
  const playRef = useRef(play)
  /** undefined until the IntersectionObserver has reported (don't touch a video the early script started) */
  const inView = useRef<boolean | undefined>(undefined)

  useEffect(() => {
    playRef.current = play
    const v = ref.current
    if (v && inView.current !== undefined) syncPlayback(v, inView.current, play)
  }, [play, ref])

  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting
        syncPlayback(v, entry.isIntersecting, playRef.current)
      },
      { rootMargin: '100px' },
    )
    io.observe(v)
    // Safety net: Safari occasionally fires `ended` on looping videos (notably WebM) instead of restarting.
    const restart = () => {
      if (!v.loop || !inView.current || !(playRef.current ?? autoplayAllowed())) return
      v.currentTime = 0
      void v.play().catch(() => {})
    }
    v.addEventListener('ended', restart)
    return () => {
      io.disconnect()
      v.removeEventListener('ended', restart)
    }
  }, [ref])
}

function syncPlayback(v: HTMLVideoElement, inView: boolean, play: boolean | null) {
  if (inView && (play ?? autoplayAllowed())) void v.play().catch(() => {})
  else if (!v.paused) v.pause()
}
