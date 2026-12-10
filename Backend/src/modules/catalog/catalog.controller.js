import { toPage } from '../../lib/pagination.js'
import { serializeOwnerEvent, serializePublicEvent } from './event.model.js'
import * as catalog from './catalog.service.js'

export async function listEvents(ctx) {
    const { events, total } = await catalog.listPublished(ctx.state.query)
    ctx.body = toPage(events.map(serializePublicEvent), ctx.state.query, total)
}

export async function getEvent(ctx) {
    ctx.body = serializePublicEvent(await catalog.getPublished(ctx.params.id))
}

export async function createEvent(ctx) {
    const event = await catalog.createEvent(ctx.state.auth, ctx.state.body)
    ctx.status = 201
    ctx.set('Location', `/api/v1/users/me/events/${event._id}`)
    ctx.body = serializeOwnerEvent(event)
}

export async function updateEvent(ctx) {
    ctx.body = serializeOwnerEvent(await catalog.updateEvent(ctx.state.auth, ctx.params.id, ctx.state.body))
}

export async function listMyEvents(ctx) {
    const { events, total } = await catalog.listMine(ctx.state.auth, ctx.state.query)
    ctx.body = toPage(events.map(serializeOwnerEvent), ctx.state.query, total)
}

export async function getMyEvent(ctx) {
    ctx.body = serializeOwnerEvent(await catalog.getMine(ctx.state.auth, ctx.params.id))
}