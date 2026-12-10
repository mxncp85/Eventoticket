import { toPage } from '../../lib/pagination.js'
import { serializeTicket } from './ticket.model.js'
import * as tickets from './ticket.service.js'

export async function listMyTickets(ctx) {
    const { tickets: rows, total } = await tickets.listMine(ctx.state.auth.userId, ctx.state.query)
    ctx.body = toPage(rows.map(serializeTicket), ctx.state.query, total)
}

export async function getMyTicket(ctx) {
    ctx.body = serializeTicket(await tickets.getMine(ctx.state.auth.userId, ctx.params.id))
}
