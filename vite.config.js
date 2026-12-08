import { defineConfig } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

const assetsRoot = path.resolve('assets')

const mime = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
}

function isInside(root, file) {
  const rel = path.relative(root, file)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

function serveAssets(req, res, next) {
  try {
    const url = req.url || ''
    if (!url.startsWith('/assets/')) return next()
    const rel = decodeURIComponent(url.slice('/assets/'.length).split('?')[0])
    if (!rel) return next()
    const file = path.resolve(assetsRoot, rel)
    if (!isInside(assetsRoot, file)) return next()
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) return next()
      res.setHeader('Content-Type', mime[path.extname(file).toLowerCase()] || 'application/octet-stream')
      res.setHeader('Cache-Control', 'no-cache')
      fs.createReadStream(file).pipe(res)
    })
  } catch {
    next()
  }
}

function copyAssets() {
  if (!fs.existsSync(assetsRoot)) return
  const out = path.resolve('dist/assets')
  fs.mkdirSync(out, { recursive: true })
  for (const name of fs.readdirSync(assetsRoot)) {
    if (name.startsWith('.')) continue
    const from = path.join(assetsRoot, name)
    if (fs.statSync(from).isFile()) fs.copyFileSync(from, path.join(out, name))
  }
}

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5317, strictPort: true },
  preview: { host: '127.0.0.1', port: 5317, strictPort: true },
  plugins: [
    {
      name: 'epoch-backgrounds',
      configureServer(server) {
        server.middlewares.use(serveAssets)
      },
      configurePreviewServer(server) {
        server.middlewares.use(serveAssets)
      },
      writeBundle() {
        copyAssets()
      },
    },
  ],
})
