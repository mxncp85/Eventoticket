import { toPage } from '../../lib/pagination.js'
import { serializeBooking } from './booking.model.js'
import * as bookings from './booking.service.js'

export async function createBooking(ctx) {
    const booking = await bookings.createBooking(ctx.state.auth.userId, ctx.params.id, ctx.state.body.quantity)
    ctx.status = 201
    ctx.set('Location', `/api/v1/bookings/${booking._id}`)
    ctx.body = serializeBooking(booking)
}

export async function getBooking(ctx) {
    ctx.body = serializeBooking(await bookings.getBooking(ctx.state.auth.userId, ctx.params.id))
}

export async function listMyBookings(ctx) {
    const { bookings: rows, total } = await bookings.listMine(ctx.state.auth.userId, ctx.state.query)
    ctx.body = toPage(rows.map(serializeBooking), ctx.state.query, total)
}

export async function releaseBooking(ctx) {
    ctx.body = serializeBooking(await bookings.releaseBooking(ctx.state.auth.userId, ctx.params.id))
}

export async function payBooking(ctx) {
    const booking = await bookings.payBooking(ctx.state.auth.userId, ctx.params.id, ctx.state.body)
    ctx.status = 201
    ctx.body = serializeBooking(booking)
}
