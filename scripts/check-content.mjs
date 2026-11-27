// Content sanity check, first step of `npm run build`:
// - every content/cs/<file>.json has a content/en/<file>.json with at least the same keys (deep)
// - every page in content/pages.json has cs + en path/title/description/keywords
// Missing translations fail the build; extra keys or different array lengths only warn.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '../content')
const LOCALES = ['cs', 'en']
const errors = []
const warnings = []

const read = (f) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'))
  } catch (e) {
    errors.push(`${path.relative(ROOT, f)}: ${e.message}`)
    return undefined
  }
}

function compare(cs, en, where) {
  if (Array.isArray(cs)) {
    if (!Array.isArray(en)) return errors.push(`${where}: should be a list in en`)
    if (cs.length !== en.length) warnings.push(`${where}: cs has ${cs.length} items, en has ${en.length}`)
    cs.forEach((v, i) => i < en.length && compare(v, en[i], `${where}[${i}]`))
    return
  }
  if (cs && typeof cs === 'object') {
    if (!en || typeof en !== 'object' || Array.isArray(en)) return errors.push(`${where}: should be an object in en`)
    for (const k of Object.keys(cs)) {
      if (!(k in en)) errors.push(`${where}.${k}: missing in en`)
      else compare(cs[k], en[k], `${where}.${k}`)
    }
    for (const k of Object.keys(en)) if (!(k in cs)) warnings.push(`${where}.${k}: only in en`)
    return
  }
  if (typeof cs === 'string' && cs.trim() && typeof en === 'string' && !en.trim()) warnings.push(`${where}: empty in en`)
}

for (const file of fs.readdirSync(path.join(ROOT, 'cs')).filter((f) => f.endsWith('.json'))) {
  const enFile = path.join(ROOT, 'en', file)
  if (!fs.existsSync(enFile)) {
    errors.push(`content/en/${file}: missing (content/cs/${file} exists)`)
    continue
  }
  compare(read(path.join(ROOT, 'cs', file)), read(enFile), file.replace(/\.json$/, ''))
}

const pages = read(path.join(ROOT, 'pages.json')) ?? {}
for (const [id, p] of Object.entries(pages))
  for (const l of LOCALES)
    for (const k of ['path', 'title', 'description', 'keywords'])
      if (typeof p?.[l]?.[k] !== 'string' || (k !== 'keywords' && !p[l][k].trim())) errors.push(`pages.json: ${id}.${l}.${k} is missing`)

read(path.join(ROOT, 'site.json'))

// Internal links in body text, "[label](page:<id>)" or "(page:<id>#anchor)": the id must exist in pages.json,
// otherwise the link silently renders as plain text on the site.
const linkTargets = (value, where, out) => {
  if (typeof value === 'string') for (const m of value.matchAll(/\]\(page:([^)#\s]*)/g)) out.push({ id: m[1], where })
  else if (Array.isArray(value)) value.forEach((v, i) => linkTargets(v, `${where}[${i}]`, out))
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) linkTargets(v, `${where}.${k}`, out)
  return out
}
for (const l of LOCALES)
  for (const file of fs.readdirSync(path.join(ROOT, l)).filter((f) => f.endsWith('.json'))) {
    const json = read(path.join(ROOT, l, file))
    for (const { id, where } of linkTargets(json, `${l}/${file.replace(/\.json$/, '')}`, []))
      if (!Object.hasOwn(pages, id)) errors.push(`${where}: link to unknown page "page:${id}" (ids: ${Object.keys(pages).join(', ')})`)
  }

for (const w of warnings) console.warn(`  ⚠ content: ${w}`)
if (errors.length) {
  for (const e of errors) console.error(`  ✖ content: ${e}`)
  console.error(`\nContent check failed (${errors.length} error${errors.length > 1 ? 's' : ''}).\n`)
  process.exit(1)
}
console.log('✓ content: cs/en files match')
