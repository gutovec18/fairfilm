// Contact page: enquiry form + direct contacts. Copy in content/{cs,en}/contact.json.
//
// Submission (see README → "Contact form"):
// - content/site.json → contactForm.endpoint set: the form posts there (plain HTML POST without JS; with JS a fetch
//   with FormData + `Accept: application/json`, then an inline success or error state).
// - endpoint empty: the visitor's mail app opens with a prepared message (the no-JS fallback is a mailto: form action).
// Every enquiry carries where the visitor came from (src/analytics/source.ts).
import { AnimatePresence, m } from 'motion/react'
import { AlertCircle, Check, Mail, MapPin, Phone } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import cs from '../../content/cs/contact.json'
import en from '../../content/en/contact.json'
import { readSource, sourceFields, type EnquirySource } from '../analytics/source'
import { track } from '../analytics/track'
import { Button } from '../components/ui/Button'
import { PageHero } from '../components/ui/PageHero'
import { Reveal } from '../components/ui/Reveal'
import { site } from '../data/site'
import { defineCopy, useCommon, useCopy, type Common } from '../i18n/copy'
import { useLocale } from '../i18n/locale'
import { resolveRoute, type Locale } from '../i18n/pages'
import { EASE_OUT, cx, media } from '../lib'
import s from './Contact.module.scss'

const copy = defineCopy(cs, en)
type Copy = typeof cs

/** Interest options: labels in `form.interest.options`; the key is also sent (interest_key) and tracked. */
const interests = ['commercial', 'corporate', 'event', 'rental', 'personalWorkshop', 'teamWorkshop'] as const satisfies readonly (keyof Copy['form']['interest']['options'])[]
type Interest = (typeof interests)[number]

const ENDPOINT = site.contactForm.endpoint.trim()
/** Static extra fields some form services need (e.g. Web3Forms `access_key`), from site.json. */
const HIDDEN_FIELDS: Record<string, string> = site.contactForm.hiddenFields
const TIMEOUT_MS = 20_000

type FieldName = 'name' | 'email'
type Errors = Partial<Record<FieldName, string>>
type Status = { kind: 'idle' | 'sending' | 'sent' } | { kind: 'mailto' | 'error'; mailto: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** cs copy carries non-breaking spaces (typography); plain spaces in e-mail text. */
const plain = (v: string) => v.replace(/ /g, ' ')
const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '')

export function Contact() {
  const t = useCopy(copy)
  const common = useCommon()
  const locale = useLocale()
  const [interest, setInterest] = useState<Interest>(interests[0])
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  const clearError = (name: FieldName) => errors[name] && setErrors((e) => ({ ...e, [name]: undefined }))

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (status.kind === 'sending') return
    const form = e.currentTarget
    const data = new FormData(form)
    const get = (k: string) => String(data.get(k) ?? '').trim()

    if (get('website')) return setStatus(ENDPOINT ? { kind: 'sent' } : { kind: 'mailto', mailto: '' }) // honeypot: pretend it worked

    const next: Errors = {}
    if (!get('name')) next.name = t.form.errors.name
    if (!EMAIL_RE.test(get('email'))) next.email = t.form.errors.email
    setErrors(next)
    const firstInvalid = (['name', 'email'] as const).find((k) => next[k])
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`#f-${firstInvalid}`)?.focus()
      return
    }

    const source = readSource()
    const fields = sourceFields(source)
    const interestLabel = plain(t.form.interest.options[interest])
    const subject = plain(fill(t.message.subject, { interest: interestLabel }))
    const sourceText = sourceSummary(source, t, common, locale)
    const body = [
      `${t.message.name}: ${get('name')}`,
      `${t.message.email}: ${get('email')}`,
      `${t.message.phone}: ${get('phone') || '–'}`,
      `${t.message.company}: ${get('company') || '–'}`,
      `${t.message.interest}: ${interestLabel}`,
      '',
      get('message'),
      '',
      sourceText,
    ]
      .map(plain)
      .join('\n')
    const mailto = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    const lead = { interest, site_language: locale, ...fields }

    if (!ENDPOINT) {
      track('generate_lead', { ...lead, method: 'mailto' })
      window.location.href = mailto
      setStatus({ kind: 'mailto', mailto })
      return
    }

    setStatus({ kind: 'sending' })
    data.set('interest', interestLabel)
    const extra: Record<string, string> = { interest_key: interest, subject, _subject: subject, language: locale, ...fields, source: sourceText }
    for (const [k, v] of Object.entries(extra)) data.set(k, v)
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(TIMEOUT_MS) : undefined,
      })
      // Formspree answers { ok: true }, Web3Forms { success: true }; a self-hosted script may send any 2xx.
      const json = (await res.json().catch(() => null)) as { ok?: boolean; success?: boolean } | null
      if (!res.ok || json?.ok === false || json?.success === false) throw new Error(`HTTP ${res.status}`)
      track('generate_lead', { ...lead, method: 'form' })
      setStatus({ kind: 'sent' })
    } catch {
      setStatus({ kind: 'error', mailto })
    }
  }

  const done = status.kind === 'sent' || status.kind === 'mailto'
  const reset = () => {
    setErrors({})
    setStatus({ kind: 'idle' })
  }

  return (
    <>
      <PageHero title={t.hero.title} lead={t.hero.lead} image={media('img/hero-clouds.webp')} size="compact" />

      <section className={s.section} id="obsah">
        <div className={cx('container', s.grid)}>
          <Reveal className={s.formWrap}>
            <AnimatePresence mode="wait" initial={false}>
              {done ? (
                <Done key="done" status={status} t={t} onAgain={reset} />
              ) : (
                <m.form
                  key="form"
                  // With JS we validate ourselves (localized messages); without JS the browser's native validation applies.
                  ref={(el: HTMLFormElement | null) => {
                    if (el) el.noValidate = true
                  }}
                  className={s.form}
                  onSubmit={submit}
                  aria-label={t.form.label}
                  aria-busy={status.kind === 'sending'}
                  {...(ENDPOINT
                    ? { action: ENDPOINT, method: 'post' }
                    : { action: `mailto:${site.email}`, method: 'post', encType: 'text/plain' })}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4, ease: EASE_OUT }}
                >
                  <fieldset className={s.chips}>
                    <legend>{t.form.interest.legend}</legend>
                    {interests.map((key) => (
                      <label key={key} className={cx(s.chip, interest === key && s.chipOn)}>
                        <input
                          type="radio"
                          name="interest"
                          value={t.form.interest.options[key]}
                          checked={interest === key}
                          onChange={() => setInterest(key)}
                        />
                        {t.form.interest.options[key]}
                      </label>
                    ))}
                  </fieldset>

                  <div className={s.row}>
                    <Field label={t.form.fields.name} name="name" required error={errors.name} autoComplete="name" onInput={() => clearError('name')} />
                    <Field
                      label={t.form.fields.email}
                      name="email"
                      type="email"
                      required
                      error={errors.email}
                      autoComplete="email"
                      inputMode="email"
                      onInput={() => clearError('email')}
                    />
                  </div>
                  <div className={s.row}>
                    <Field label={t.form.fields.phone} name="phone" type="tel" autoComplete="tel" inputMode="tel" />
                    <Field label={t.form.fields.company} name="company" autoComplete="organization" />
                  </div>
                  <Field label={t.form.fields.message} name="message" textarea />

                  <input type="hidden" name="language" value={locale} />
                  {Object.entries(HIDDEN_FIELDS).map(([k, v]) => (
                    <input key={k} type="hidden" name={k} value={v} />
                  ))}

                  {/* Spam trap: invisible to people, filled in by bots. Enquiries with it filled are discarded. */}
                  <div className={s.trap} aria-hidden="true">
                    <label htmlFor="f-website">{t.form.honeypot}</label>
                    <input id="f-website" type="text" name="website" tabIndex={-1} autoComplete="off" />
                  </div>

                  {status.kind === 'error' && (
                    <div className={s.error} role="alert">
                      <AlertCircle size={18} aria-hidden />
                      <p>{t.error.text}</p>
                      <a href={status.mailto} className={s.errorLink}>
                        {t.error.mailto}: {site.email}
                      </a>
                    </div>
                  )}

                  <div className={s.submit}>
                    <div className={s.notes}>
                      <p>{t.form.requiredNote}</p>
                      <p>{t.form.privacy}</p>
                    </div>
                    <Button type="submit">{status.kind === 'sending' ? t.form.sending : t.form.submit}</Button>
                  </div>
                </m.form>
              )}
            </AnimatePresence>
          </Reveal>

          <aside className={s.side}>
            <Reveal className={s.card}>
              <h2 className={s.cardLabel}>
                <Phone size={14} aria-hidden /> {t.side.phone}
              </h2>
              <a href={site.phoneHref} className={s.big}>
                {site.phone}
              </a>
            </Reveal>
            <Reveal className={s.card} delay={0.06}>
              <h2 className={s.cardLabel}>
                <Mail size={14} aria-hidden /> {t.side.email}
              </h2>
              <a href={`mailto:${site.email}`} className={s.big}>
                {site.email}
              </a>
              <a href={`mailto:${site.directorEmail}`}>
                {t.side.director} {site.director}: {site.directorEmail}
              </a>
            </Reveal>
            <Reveal className={s.card} delay={0.12}>
              <h2 className={s.cardLabel}>
                <MapPin size={14} aria-hidden /> {site.studio.label}
              </h2>
              <address className={s.addr}>
                {site.studio.lines.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </address>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={s.mapLink}>
                {t.map.open}
              </a>
              <h2 className={cx(s.cardLabel, s.cardLabelGap)}>{common.footer.billingHeading}</h2>
              <address>
                {site.billing.lines.map((l) => (
                  <span key={l}>{l}</span>
                ))}
                <span>{common.footer.vatPayer}</span>
              </address>
            </Reveal>
          </aside>
        </div>

        <Reveal className={cx('container', s.mapWrap)}>
          <MapEmbed t={t} />
        </Reveal>
      </section>
    </>
  )
}

const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.studio.mapQuery)}`

/** Google Maps loads only when asked for: no third-party request (or cookie) on a plain visit. */
function MapEmbed({ t }: { t: Copy }) {
  const [show, setShow] = useState(false)
  const title = `${t.map.title}: ${site.studio.label}, ${site.studio.mapQuery}`
  return (
    <div className={s.map}>
      {show ? (
        <iframe
          title={title}
          src={`https://www.google.com/maps?q=${encodeURIComponent(site.studio.mapQuery)}&output=embed`}
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <div className={s.mapFacade}>
          <button type="button" className={s.mapBtn} onClick={() => setShow(true)} data-noscript="hide">
            <MapPin size={18} aria-hidden /> {t.map.show}
          </button>
          <p>{t.map.note}</p>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
            {t.map.open}
          </a>
        </div>
      )}
      <span className={s.pin} aria-hidden>
        {site.studio.label}
      </span>
    </div>
  )
}

/** Inline confirmation: "sent" (endpoint) or "mailto" (mail app opened; honest that it is not sent yet). */
function Done({ status, t, onAgain }: { status: Status; t: Copy; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    heading.current?.parentElement?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])
  const mailto = status.kind === 'mailto' ? status : undefined
  const text = mailto ? t.mailto.text : t.sent.text
  return (
    <m.div
      className={s.success}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
    >
      <span className={s.okIcon} aria-hidden>
        {mailto ? <Mail size={26} /> : <Check size={28} />}
      </span>
      <h2 ref={heading} tabIndex={-1}>
        {mailto ? t.mailto.title : t.sent.title}
      </h2>
      <p>{withEmail(text)}</p>
      <div className={s.successActions}>
        {mailto?.mailto && (
          <Button href={mailto.mailto} icon={<Mail size={18} />}>
            {t.mailto.retry}
          </Button>
        )}
        <Button variant="ghost" onClick={onAgain}>
          {mailto ? t.mailto.again : t.sent.again}
        </Button>
      </div>
    </m.div>
  )
}

/** Replaces "{email}" in a copy string with a mailto link. */
function withEmail(text: string): ReactNode {
  const [before, after] = text.split('{email}')
  if (after === undefined) return text
  return (
    <>
      {before}
      <a href={`mailto:${site.email}`}>{site.email}</a>
      {after}
    </>
  )
}

/** "Reklamní spoty (/reklamni-spoty/)" for a path of this site. */
function pageLabel(path: string, common: Common): string {
  const id = resolveRoute(path).id
  return id === 'notFound' ? path : `${common.pages[id].label} (${path})`
}

/** Human-readable "where did this enquiry come from" block for the e-mail. */
function sourceSummary(src: EnquirySource, t: Copy, common: Common, locale: Locale): string {
  const m = t.message
  const utm = (['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const)
    .filter((k) => src[k])
    .map((k) => `${k.slice(4)}=${src[k]}`)
    .join(' · ')
  const clicks = [src.gclid && 'Google Ads (gclid)', src.fbclid && 'Meta (fbclid)'].filter(Boolean).join(', ')
  const lines = [
    `— ${m.sourceHeading} —`,
    utm && `${m.campaign}: ${utm}`,
    clicks && `${m.adClick}: ${clicks}`,
    `${m.referrer}: ${src.referrer || m.direct}`,
    src.landing && `${m.landing}: ${pageLabel(src.landing, common)}`,
    `${m.formFrom}: ${src.formFrom ? pageLabel(src.formFrom, common) : m.formFromDirect}`,
    `${m.language}: ${common.language.current} (${locale})`,
  ]
  return plain(lines.filter(Boolean).join('\n'))
}

type FieldProps = {
  label: string
  name: string
  type?: string
  textarea?: boolean
  required?: boolean
  error?: string
  autoComplete?: string
  inputMode?: 'email' | 'tel' | 'text'
  onInput?: () => void
}

/** Floating-label field: real <label for>, error linked via aria-describedby and announced (role="alert"). */
function Field({ label, name, type = 'text', textarea, required, error, autoComplete, inputMode, onInput }: FieldProps) {
  const id = `f-${name}`
  const errId = `${id}-error`
  const a11y = {
    id,
    name,
    placeholder: ' ',
    required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errId : undefined,
    onInput,
  }
  return (
    <div className={cx(s.field, error && s.invalid)}>
      {textarea ? <textarea {...a11y} rows={5} /> : <input {...a11y} type={type} autoComplete={autoComplete} inputMode={inputMode} />}
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden> *</span>}
      </label>
      <span className={s.lineFx} aria-hidden />
      {error && (
        <p id={errId} className={s.fieldError} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
