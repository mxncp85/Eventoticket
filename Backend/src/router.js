import Router from '@koa/router'
import { isDbConnected } from './db.js'
import { registerAuthRoutes } from './modules/auth/auth.routes.js'
import { registerBookingRoutes } from './modules/booking/booking.routes.js'
import { HttpError } from './lib/http-error.js'
import { registerCatalogRoutes } from './modules/catalog/catalog.routes.js'
import { registerTicketRoutes } from './modules/payment/ticket.routes.js'



export const router = new Router({ prefix: '/api/v1' })


router.param('id', async (id, ctx, next) => {
  if (!/^[0-9a-f]{24}$/i.test(id)) throw new HttpError(404, 'Ressource introuvable.')
  await next()
})


router.get('/health', (ctx) => {
  ctx.status = isDbConnected() ? 200 : 503
  ctx.body = { status: isDbConnected() ? 'ok' : 'unavailable' }
})

// Branchez ici les routes de vos modules.
registerAuthRoutes(router)
registerCatalogRoutes(router)
registerBookingRoutes(router)
registerTicketRoutes(router)
