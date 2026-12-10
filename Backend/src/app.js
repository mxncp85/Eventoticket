import Koa from 'koa'
import { bodyParser } from '@koa/bodyparser'
import respond from 'koa-respond'
import { router } from './router.js'
import cors from '@koa/cors'
import { config } from './config.js'
import { securityHeaders } from './middlewares/security-headers.js'
import { errorHandler } from './middlewares/error-handler.js'


export const app = new Koa()

// Le gestionnaire enveloppe tout le reste : il doit être enregistré en premier.
app.use(errorHandler)
app.use(securityHeaders)
app.use(
    cors({
        origin: config.clientOrigin, // une seule origine, jamais '*'
        credentials: true, // nécessaire pour le cookie de rafraîchissement
        allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        exposeHeaders: ['Location', 'Retry-After'],
    }),
)
app.use(bodyParser({ jsonLimit: '10kb' }))
app.use(respond())
app.use(router.routes())
app.use(router.allowedMethods())


