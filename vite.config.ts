import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Dev only: page URLs may end in ".html" (see content/pages.json). Vite's dev server serves .html
 * requests as files and 404s when there is none, so route those to the app like any other URL.
 */
function htmlRoutesInDev(): Plugin {
  return {
    name: 'fairfilm:html-routes-in-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const pathname = (req.url ?? '').split('?')[0]
        if (pathname.endsWith('.html') && !fs.existsSync(path.join(server.config.root, decodeURI(pathname)))) req.url = '/index.html'
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), htmlRoutesInDev()],
  css: {
    preprocessorOptions: {
      scss: {
        // Tokens + mixins are available in every .scss / .module.scss without an explicit @use
        loadPaths: [path.resolve(import.meta.dirname, 'src/styles')],
        additionalData: `@use "abstracts" as *;\n`,
      },
    },
  },
  build: isSsrBuild
    ? { outDir: 'dist-ssr', copyPublicDir: false, emptyOutDir: true }
    : {
        // One stylesheet for the whole site, linked from every prerendered page: pages are fully styled
        // without JavaScript and when saved as plain HTML.
        cssCodeSplit: false,
        // Lets the prerenderer add <link rel="modulepreload"> for each page's own chunk
        manifest: true,
      },
}))
