import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Development only. The art studio (/art/) renders the 3D objects in the
 * browser and posts each finished picture here, which saves it in art/renders.
 * It never runs in the published site.
 */
function saveRenders(): Plugin {
  return {
    name: 'save-renders',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__save', (req, res) => {
        const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? ''
        if (req.method !== 'POST' || !/^[a-z0-9-]+\.png$/.test(name)) {
          res.statusCode = 400
          return res.end('bad request')
        }
        const chunks: Buffer[] = []
        req.on('data', (c: Buffer) => chunks.push(c))
        req.on('end', () => {
          const dir = resolve(import.meta.dirname, 'art/renders')
          mkdirSync(dir, { recursive: true })
          writeFileSync(resolve(dir, name), Buffer.concat(chunks))
          res.end('saved')
        })
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), saveRenders()],
  server: { port: 5183, strictPort: true, watch: { ignored: ['**/art/renders/**'] } },
})
