import type { ReactNode } from 'react'
import { pageIds, type PageId } from '../i18n/pages'
import { PageLink } from './PageLink'

/**
 * Tiny inline markup for body text in the content JSON files (no HTML in JSON):
 *
 *   **strong**                       → <strong>
 *   *emphasis*                       → <em>   (rendered in the brand colour in most blocks)
 *   [label](page:corporate)          → internal link by page id (current locale)
 *   [label](page:corporate#postup)   → … with an in-page anchor
 *   [label](https://…) / (mailto:…) / (tel:…) → external / mail / phone link
 *
 * Paragraphs: <RichText block> splits on blank lines ("\n\n") into <p> elements.
 */
const TOKEN = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g

function rich(text: string, keyPrefix = 'r'): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const key = `${keyPrefix}${i++}`
    if (m[1] !== undefined) out.push(<strong key={key}>{rich(m[1], key)}</strong>)
    else if (m[2] !== undefined) out.push(<em key={key}>{rich(m[2], key)}</em>)
    else out.push(<RichLink key={key} href={m[4]}>{rich(m[3], key)}</RichLink>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function RichLink({ href, children }: { href: string; children: ReactNode }) {
  if (href.startsWith('page:')) {
    const [id, hash] = href.slice(5).split('#')
    if (!pageIds.includes(id as PageId)) {
      if (import.meta.env.DEV) console.warn(`RichText: unknown page id "${id}"`)
      return <>{children}</>
    }
    return (
      <PageLink to={id as PageId} hash={hash} className="rich-link">
        {children}
      </PageLink>
    )
  }
  const external = /^https?:/.test(href)
  return (
    <a href={href} className="rich-link" {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  )
}

/** Renders a content string with inline markup. `block` splits paragraphs ("\n\n") into <p>. */
export function RichText({ text, block = false }: { text: string; block?: boolean }) {
  if (!block) return <>{rich(text)}</>
  return (
    <>
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i}>{rich(para, `p${i}-`)}</p>
      ))}
    </>
  )
}
