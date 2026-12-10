import { validate } from '../../middlewares/validate.js'
import { authenticate } from '../auth/auth.middleware.js'
import { getMyTicket, listMyTickets } from './ticket.controller.js'
import { listTicketsSchema } from './ticket.schemas.js'

export function registerTicketRoutes(router) {
    router.get('/users/me/tickets', authenticate, validate(listTicketsSchema, 'query'), listMyTickets)
    router.get('/users/me/tickets/:id', authenticate, getMyTicket)
}
