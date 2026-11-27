export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const EASE_CINE = [0.7, 0, 0.2, 1] as const
export const EASE_OUT = [0.16, 1, 0.3, 1] as const

export const media = (p: string) => `/media/${p}`

/**
 * May decorative background videos play on their own? Not when the visitor asked for reduced motion or
 * for reduced data use (Save-Data). Then they show their poster only. Always false on the server.
 * (index.html has an inline copy of this check that starts the prerendered videos before hydration.)
 */
export function autoplayAllowed(): boolean {
  if (typeof window === 'undefined') return false
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && !nav.connection?.saveData
}

/** requestIdleCallback with a Safari fallback. */
function whenIdle(cb: () => void, timeout = 2000): number {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  return w.requestIdleCallback ? w.requestIdleCallback(cb, { timeout }) : window.setTimeout(cb, 200)
}

/** Resolves once the page has fully loaded and the main thread has had a moment of idle time. */
export function afterLoadIdle(timeout = 2500): Promise<void> {
  return new Promise((resolve) => {
    const go = () => whenIdle(() => resolve(), timeout)
    if (document.readyState === 'complete') go()
    else window.addEventListener('load', go, { once: true })
  })
}
