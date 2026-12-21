import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { type Connect, defineConfig } from 'vite'

const APPS = ['pomo', 'koidorov2', 'koidorov2/gallery']

// Vite's SPA fallback serves the portfolio for `/pomo`; GitHub Pages redirects it, so match that.
const appRedirect: Connect.NextHandleFunction = (req, res, next) => {
  const path = req.url?.split('?')[0].slice(1) ?? ''
  if (!APPS.includes(path)) return next()
  res.writeHead(301, { Location: `/${path}/` }).end()
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'app-redirect',
      configureServer: (server) => void server.middlewares.use(appRedirect),
      configurePreviewServer: (server) => void server.middlewares.use(appRedirect),
    },
  ],
  // GitHub Pages serves this from the repo root. For a project page at
  // https://<user>.github.io/<repo>/, set this to '/<repo>/' instead.
  base: '/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        ...Object.fromEntries(
          APPS.map((app) => [app, fileURLToPath(new URL(`./${app}/index.html`, import.meta.url))]),
        ),
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
})
