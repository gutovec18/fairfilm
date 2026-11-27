// Plain static file server for dist/ with NO rewrites: behaves like Apache / any static host.
//   node scripts/serve-dist.mjs [port]
// - "/dir/" serves dir/index.html, "/dir" redirects to "/dir/" (like Apache mod_dir)
// - unknown URLs get 404.html (en/404.html under /en/) with status 404
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../dist')
const port = Number(process.argv[2] ?? 4173)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}

const isFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile()

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    let pathname
    try {
      pathname = decodeURIComponent(url.pathname)
    } catch {
      pathname = url.pathname
    }
    let file = path.join(root, pathname)
    if (!file.startsWith(root)) file = root
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: url.pathname + '/' + url.search })
        return res.end()
      }
      file = path.join(file, 'index.html')
    }
    let status = 200
    if (!isFile(file)) {
      status = 404
      const en = path.join(root, 'en/404.html')
      file = pathname.startsWith('/en/') && isFile(en) ? en : path.join(root, '404.html')
    }
    res.writeHead(status, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  .listen(port, () => console.log(`dist/ on http://localhost:${port} (static, no rewrites)`))
