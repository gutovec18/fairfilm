// Static site generation. Runs after `vite build` (client) and `vite build --ssr` (dist-ssr/entry-server.js).
//
// For every page in content/pages.json and every locale it writes a complete HTML file at exactly the
// configured path ("/a/b.html" → dist/a/b.html, "/a/b/" → dist/a/b/index.html), plus:
//   404.html + en/404.html, a redirect stub for every alias, sitemap.xml, robots.txt,
//   .htaccess (Apache), _redirects (Netlify) and the `redirects` list in vercel.json.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = path.resolve(import.meta.dirname, '..')
const DIST = path.join(ROOT, 'dist')
const SSR = path.join(ROOT, 'dist-ssr')
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'))
const SITE_URL = site.siteUrl.replace(/\/$/, '')

const fail = (msg) => {
  console.error(`\n✖ prerender: ${msg}\n`)
  process.exit(1)
}

/* ---------- template ---------- */
const TEMPLATE_MARK = '<!--app-html-->'
const savedTemplate = path.join(SSR, 'template.html')
let template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')
if (template.includes(TEMPLATE_MARK)) fs.writeFileSync(savedTemplate, template)
else if (fs.existsSync(savedTemplate)) template = fs.readFileSync(savedTemplate, 'utf8')
else fail('dist/index.html is not the Vite template; run `vite build` first.')

const { render, LOCALES, pageIds, pages, pagePath, notFoundPaths, common } = await import(
  pathToFileURL(path.join(SSR, 'entry-server.js')).href
)

/* ---------- validation ---------- */
const validPath = (p) => typeof p === 'string' && p.startsWith('/') && (p.endsWith('/') || p.endsWith('.html')) && !/[\s?#"<>\\]/.test(p)
/** "/a/b.html" → dist/a/b.html, "/a/b/" → dist/a/b/index.html */
const outFile = (p) => path.join(DIST, p.endsWith('/') ? p + 'index.html' : p)

const owners = new Map()
const claim = (p, owner) => {
  const f = outFile(p)
  if (owners.has(f)) fail(`${owner} writes ${path.relative(DIST, f)}, which ${owners.get(f)} already writes.`)
  owners.set(f, owner)
}
for (const id of pageIds) {
  for (const l of LOCALES) {
    const p = pages[id][l].path
    if (!validPath(p)) fail(`content/pages.json → ${id}.${l}.path "${p}" must start with "/" and end with "/" or ".html".`)
    claim(p, `${id}.${l}`)
  }
}
for (const l of LOCALES) claim(notFoundPaths[l], `404.${l}`)
for (const id of pageIds)
  for (const a of pages[id].aliases ?? []) {
    if (!validPath(a)) fail(`content/pages.json → ${id}.aliases "${a}" must start with "/" and end with "/" or ".html".`)
    claim(a, `${id}.aliases`)
  }

/* ---------- modulepreload per page (from the Vite manifest) ---------- */
const manifest = JSON.parse(fs.readFileSync(path.join(DIST, '.vite/manifest.json'), 'utf8'))
function chunkFiles(src, seen = new Set()) {
  const entry = manifest[src]
  if (!entry || entry.isEntry || seen.has(src)) return []
  seen.add(src)
  return [entry.file, ...(entry.imports ?? []).flatMap((i) => chunkFiles(i, seen))]
}
const preloadsFor = (id) => {
  const src = `src/pages/${id[0].toUpperCase()}${id.slice(1)}.tsx`
  if (!manifest[src]) console.warn(`  (no manifest entry for ${src}; no modulepreload)`)
  return [...new Set(chunkFiles(src))].map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`).join('\n    ')
}

/* ---------- pages ---------- */
// Function replacements: a string replacement would expand "$&", "$'", "$`", "$$" found in the content.
function page({ lang, head, html }, id) {
  return template
    .replace(/<html lang="[^"]*">/, () => `<html lang="${lang}">`)
    .replace('<!--app-head-->', () => `${head}\n    ${preloadsFor(id)}`)
    .replace(TEMPLATE_MARK, () => html)
}
const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

let count = 0
for (const id of pageIds)
  for (const l of LOCALES) {
    const p = pages[id][l].path
    const r = await render(p)
    if (/<template id="B:|\$RC\(/.test(r.html)) fail(`${p}: rendered with an out-of-order Suspense boundary (content not inline)`)
    if (r.route.id !== id || r.route.locale !== l) fail(`${p} resolved to ${r.route.id}.${r.route.locale}, expected ${id}.${l}`)
    write(outFile(p), page(r, id))
    count++
  }
for (const l of LOCALES) {
  const r = await render(notFoundPaths[l])
  write(outFile(notFoundPaths[l]), page(r, 'notFound'))
  count++
}

/* ---------- alias redirect stubs (fallback when the server ignores .htaccess / vercel.json) ---------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const aliases = pageIds.flatMap((id) => (pages[id].aliases ?? []).map((from) => ({ id, from, to: pagePath(id, 'cs') })))
for (const { id, from, to } of aliases) {
  const title = pages[id].cs.title
  write(
    outFile(from),
    `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${esc(SITE_URL + to)}">
<meta http-equiv="refresh" content="0; url=${esc(to)}">
</head>
<body>
<p>${esc(common.cs.redirect.moved)} <a href="${esc(to)}">${esc(title)}</a></p>
</body>
</html>
`,
  )
}

/* ---------- sitemap.xml + robots.txt ---------- */
const urls = pageIds.flatMap((id) =>
  LOCALES.map((l) => {
    const alts = [...LOCALES.map((a) => [a, pages[id][a].path]), ['x-default', pages[id].cs.path]]
      .map(([hl, p]) => `    <xhtml:link rel="alternate" hreflang="${hl}" href="${esc(SITE_URL + p)}"/>`)
      .join('\n')
    return `  <url>\n    <loc>${esc(SITE_URL + pages[id][l].path)}</loc>\n${alts}\n  </url>`
  }),
)
write(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`,
)
write(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)

/* ---------- redirects for hosts ---------- */
// Directory aliases ("/old/") also match "/old" and "/old/index.html".
const variants = (from) => (from.endsWith('/') ? [from, from.slice(0, -1), from + 'index.html'] : [from])
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const htRedirects = aliases
  .map(({ from, to }) => {
    const re = from.endsWith('/') ? `^${reEsc(from.slice(0, -1))}(/|/index\\.html)?$` : `^${reEsc(from)}$`
    return `RedirectMatch 301 "${re}" "${to}"`
  })
  .join('\n')

write(
  path.join(DIST, '.htaccess'),
  `# Generated by scripts/prerender.mjs from content/pages.json. Do not edit by hand.
# (No "Options -Indexes": hosts whose AllowOverride excludes Options answer 500 for the whole site. See README.)
DirectoryIndex index.html
AddDefaultCharset utf-8

# Unknown URLs: the static 404 page (English one under /en/)
ErrorDocument 404 /404.html
<If "%{REQUEST_URI} =~ m#^/en/#">
  ErrorDocument 404 /en/404.html
</If>

# Old URLs (aliases in content/pages.json) → current pages, permanently
<IfModule mod_alias.c>
${htRedirects}
</IfModule>

<IfModule mod_mime.c>
  AddType image/webp .webp
  AddType font/woff2 .woff2
  AddType video/mp4 .mp4
  AddType video/webm .webm
  AddType application/manifest+json .webmanifest
</IfModule>

# Caching: hashed build assets and fonts forever, media for 30 days, HTML always revalidated
<IfModule mod_headers.c>
  <If "%{REQUEST_URI} =~ m#^/(assets|fonts)/#">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </If>
  <ElseIf "%{REQUEST_URI} =~ m#^/media/#">
    Header set Cache-Control "public, max-age=2592000, stale-while-revalidate=604800"
  </ElseIf>
  <FilesMatch "\\.(html|xml|txt)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>
<IfModule !mod_headers.c>
  <IfModule mod_expires.c>
    ExpiresActive On
    ExpiresByType text/css "access plus 1 year"
    ExpiresByType text/javascript "access plus 1 year"
    ExpiresByType application/javascript "access plus 1 year"
    ExpiresByType font/woff2 "access plus 1 year"
    ExpiresByType image/webp "access plus 30 days"
    ExpiresByType image/png "access plus 30 days"
    ExpiresByType image/jpeg "access plus 30 days"
    ExpiresByType video/mp4 "access plus 30 days"
    ExpiresByType video/webm "access plus 30 days"
    ExpiresByType text/html "access plus 0 seconds"
  </IfModule>
</IfModule>

# Compression: Brotli where available, gzip otherwise
<IfModule mod_brotli.c>
  AddOutputFilterByType BROTLI_COMPRESS text/html text/css text/plain text/xml application/xml application/json text/javascript application/javascript image/svg+xml
</IfModule>
<IfModule !mod_brotli.c>
  <IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml application/xml application/json text/javascript application/javascript image/svg+xml
  </IfModule>
</IfModule>
`,
)

// Netlify-style _redirects (also understood by Cloudflare Pages). The last rule serves the English 404 page for
// unknown /en/ URLs (it applies only where no file exists; the root 404.html covers everything else).
write(
  path.join(DIST, '_redirects'),
  [...aliases.flatMap(({ from, to }) => variants(from).map((v) => `${v}  ${to}  301`)), `/en/*  ${notFoundPaths.en}  404`].join('\n') + '\n',
)

// vercel.json lives in the repo root (Vercel reads it before building): keep its redirects in sync
const vercelFile = path.join(ROOT, 'vercel.json')
const vercel = JSON.parse(fs.readFileSync(vercelFile, 'utf8'))
delete vercel.rewrites
vercel.redirects = aliases.flatMap(({ from, to }) => variants(from).map((v) => ({ source: v, destination: to, permanent: true })))
const nextVercel = JSON.stringify(vercel, null, 2) + '\n'
if (fs.readFileSync(vercelFile, 'utf8') !== nextVercel) {
  fs.writeFileSync(vercelFile, nextVercel)
  console.warn('  vercel.json redirects updated from content/pages.json: commit vercel.json.')
}

// The Vite manifest was only needed for the modulepreload links above
fs.rmSync(path.join(DIST, '.vite'), { recursive: true, force: true })

console.log(`✓ prerendered ${count} pages, ${aliases.length} redirect stubs, sitemap.xml, robots.txt, .htaccess, _redirects`)
