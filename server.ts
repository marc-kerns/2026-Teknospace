import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'

function loadLocalEnvFiles() {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename)
    if (!fs.existsSync(filePath)) continue
    try {
      const content = fs.readFileSync(filePath, 'utf8')
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line || line.startsWith('#')) continue
        const eqIdx = line.indexOf('=')
        if (eqIdx <= 0) continue
        const key = line.slice(0, eqIdx).trim()
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue
        if (process.env[key] !== undefined && process.env[key] !== '') continue
        let value = line.slice(eqIdx + 1).trim()
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1)
        }
        process.env[key] = value
      }
    } catch {
      /* Fichier .env local illisible ignoré */
    }
  }
}

loadLocalEnvFiles()

import healthHandler from './api/health.js'
import chatHandler from './api/chat.js'
import agentHandler from './ts-agent-01/api/agent.ts'
import searchResourcesHandler from './ts-agent-01/api/searchResources.ts'
import verifyDomainHandler from './ts-agent-01/api/verifyDomain.ts'
import filieresHandler from './api/filieres.js'
import teamHandler from './api/team.js'
import resourcesHandler from './api/resources.js'
import resourceCategoriesHandler from './api/resources/categories.js'
import resourceByIdHandler from './api/resources/[id].js'
import loginHandler from './api/auth/login.js'
import logoutHandler from './api/auth/logout.js'
import meHandler from './api/auth/me.js'
import changePasswordHandler from './api/auth/change-password.js'
import adminActionHandler from './api/admin/[action].js'

type ApiHandler = (req: Request, res: Response) => unknown | Promise<unknown>

function wrapApi(handler: ApiHandler) {
  return async (req: Request, res: Response) => {
    try {
      await handler(req, res)
    } catch (error) {
      if (!res.headersSent) {
        console.error('[edupath api error]', error)
        res.status(500).json({ error: 'Erreur serveur.', code: 'SERVER_ERROR' })
      } else if (!res.writableEnded) {
        res.end()
      }
    }
  }
}

async function startServer() {
  const app = express()
  const httpServer = http.createServer(app)
  const port = Number(process.env.PORT) || 3000
  const isProd = process.env.NODE_ENV === 'production'

  app.set('trust proxy', 1)
  app.disable('x-powered-by')

  app.use((req: Request, res: Response, next: NextFunction) => {
    let decodedUrl = req.url || ''
    try {
      decodedUrl = decodeURIComponent(decodedUrl)
    } catch {
      /* URL mal encodée : laisser passer vers le routeur normal */
    }
    if (
      /(^|\/)(server\/(data|storage)|\.env|sauvegardes|ts-agent-01\/brain|ts-agent-01\/data)(\/|$)/i.test(decodedUrl) ||
      /\.sqlite(-wal|-shm)?$/i.test(decodedUrl)
    ) {
      res.status(403).type('text/plain; charset=utf-8').send('Accès interdit.')
      return
    }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    next()
  })

  app.use('/api', express.json({ limit: '1mb' }))

  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (!err) return next()
    const status = typeof (err as { status?: unknown }).status === 'number' ? (err as { status: number }).status : 400
    if (status === 413) {
      res.status(413).json({ error: 'Corps de requête trop volumineux.', code: 'PAYLOAD_TOO_LARGE' })
      return
    }
    res.status(400).json({ error: 'Corps JSON invalide.', code: 'BAD_JSON' })
  })

  app.all('/api/health', wrapApi(healthHandler as ApiHandler))
  app.all('/api/chat', wrapApi(chatHandler as ApiHandler))
  app.all('/api/agent', wrapApi(agentHandler as unknown as ApiHandler))
  app.all('/api/agent/search', wrapApi(searchResourcesHandler as unknown as ApiHandler))
  app.all('/api/agent/verify-domain', wrapApi(verifyDomainHandler as unknown as ApiHandler))
  app.all('/api/filieres', wrapApi(filieresHandler as ApiHandler))
  app.all('/api/filieres/:related/related', (req: Request, res: Response) => {
    const related = String(req.params.related || '')
    req.url = `/api/filieres?related=${encodeURIComponent(related)}`
    return wrapApi(filieresHandler as ApiHandler)(req, res)
  })
  app.all('/api/team', wrapApi(teamHandler as ApiHandler))
  app.all('/api/resources/categories', wrapApi(resourceCategoriesHandler as ApiHandler))
  app.all('/api/resources', wrapApi(resourcesHandler as ApiHandler))
  app.all('/api/resources/:id', wrapApi(resourceByIdHandler as ApiHandler))
  app.all('/api/auth/login', wrapApi(loginHandler as ApiHandler))
  app.all('/api/auth/logout', wrapApi(logoutHandler as ApiHandler))
  app.all('/api/auth/me', wrapApi(meHandler as ApiHandler))
  app.all('/api/auth/change-password', wrapApi(changePasswordHandler as ApiHandler))
  app.all('/api/admin/:action', wrapApi(adminActionHandler as ApiHandler))

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Route introuvable.', code: 'NOT_FOUND' })
  })

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  } else {
    const distDir = path.resolve(process.cwd(), 'dist')
    const assetsDir = path.join(distDir, 'assets')
    if (fs.existsSync(assetsDir)) {
      app.use(
        '/assets',
        express.static(assetsDir, {
          maxAge: '1y',
          immutable: true,
        }),
      )
    }
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
          }
        },
      }),
    )
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next()
      if (req.path.startsWith('/api/')) return next()
      const indexFile = path.join(distDir, 'index.html')
      if (!fs.existsSync(indexFile)) {
        res.status(404).type('text/plain; charset=utf-8').send('Build introuvable.')
        return
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
      res.sendFile(indexFile)
    })
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`[Edupath AI] Serveur prêt sur http://0.0.0.0:${port} (${isProd ? 'production' : 'développement'})`)
  })
}

startServer().catch((error) => {
  console.error('[Edupath AI] Échec du démarrage serveur:', error)
  process.exit(1)
})
