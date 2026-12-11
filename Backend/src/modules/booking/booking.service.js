import { config } from '../../config.js'
import { HttpError } from '../../lib/http-error.js'
import { User } from '../auth/user.model.js'
import { EventModel } from '../catalog/event.model.js'
import { assertPaymentAccepted } from '../payment/payment.service.js'
import { issueTickets } from '../payment/ticket.service.js'
import { BookingModel, snapshotEvent } from './booking.model.js'
import { expirePendingBookings } from './expire-pending-bookings.js'

const notFound = () => new HttpError(404, 'Réservation introuvable.')

async function restoreSeats(eventId, quantity) {
    await EventModel.updateOne({ _id: eventId }, { $inc: { availableSeats: quantity } })
}

export async function createBooking(userId, eventId, quantity) {
    await expirePendingBookings()

    const pending = await BookingModel.findOne({ userId, eventId, status: 'pending' })
    if (pending) {
        throw new HttpError(409, 'Vous avez déjà une réservation en attente pour cet événement.')
    }

    const now = new Date()
    const event = await EventModel.findOneAndUpdate(
        {
            _id: eventId,
            status: 'published',
            endsAt: { $gt: now },
            availableSeats: { $gte: quantity },
        },
        { $inc: { availableSeats: -quantity } },
        { returnDocument: 'after' },
    )
    if (!event) {
        const found = await EventModel.findById(eventId)
        if (!found || found.status !== 'published') throw new HttpError(404, 'Événement introuvable.')
        if (found.endsAt <= now) throw new HttpError(409, 'Cet événement est passé.')
        throw new HttpError(409, 'Pas assez de places disponibles.')
    }

    try {
        return await BookingModel.create({
            userId,
            eventId: event._id,
            event: snapshotEvent(event),
            quantity,
            unitPriceInCents: event.priceInCents,
            totalInCents: event.priceInCents * quantity,
            status: 'pending',
            expiresAt: new Date(now.getTime() + config.bookingTtlSeconds * 1000),
        })
    } catch (error) {
        await restoreSeats(event._id, quantity)
        if (error.code === 11000) {
            throw new HttpError(409, 'Vous avez déjà une réservation en attente pour cet événement.')
        }
        throw error
    }
}

export async function getBooking(userId, id) {
    await expirePendingBookings()
    const booking = await BookingModel.findOne({ _id: id, userId })
    if (!booking) throw notFound()
    return booking
}

export async function listMine(userId, query) {
    await expirePendingBookings()
    const filter = { userId }
    if (query.status) filter.status = query.status
    if (query.eventId) filter.eventId = query.eventId
    const [bookings, total] = await Promise.all([
        BookingModel.find(filter)
            .sort({ createdAt: -1, _id: 1 })
            .skip((query.page - 1) * query.limit)
            .limit(query.limit),
        BookingModel.countDocuments(filter),
    ])
    return { bookings, total }
}

export async function releaseBooking(userId, id) {
    await expirePendingBookings()
    const booking = await BookingModel.findOneAndUpdate(
        { _id: id, userId, status: 'pending' },
        { $set: { status: 'released' } },
        { returnDocument: 'after' },
    )
    if (!booking) {
        const existing = await BookingModel.findById(id)
        if (!existing || String(existing.userId) !== String(userId)) throw notFound()
        if (existing.status === 'expired') {
            throw new HttpError(409, 'Délai dépassé, les places ont été rendues.')
        }
        throw new HttpError(409, 'Cette réservation n’est plus en attente.')
    }
    await restoreSeats(booking.eventId, booking.quantity)
    return booking
}

export async function payBooking(userId, id, payment) {
    await expirePendingBookings()
    const current = await BookingModel.findOne({ _id: id, userId })
    if (!current) throw notFound()
    if (current.status === 'expired') throw new HttpError(409, 'Délai dépassé, les places ont été rendues.')
    if (current.status !== 'pending') throw new HttpError(409, 'Cette réservation n’est plus en attente.')

    assertPaymentAccepted(payment.card)

    const user = await User.findById(userId)
    if (!user) throw new HttpError(401, 'Compte introuvable.')

    // Le passage à « paid » est atomique : un paiement et une expiration ne peuvent pas gagner tous les deux.
    const paid = await BookingModel.findOneAndUpdate(
        { _id: id, userId, status: 'pending', expiresAt: { $gt: new Date() } },
        { $set: { status: 'paid', billingAddress: payment.billingAddress } },
        { returnDocument: 'after' },
    )
    if (!paid) throw new HttpError(409, 'Délai dépassé, les places ont été rendues.')

    try {
        await issueTickets(paid, user)
    } catch (error) {
        await BookingModel.updateOne({ _id: paid._id, status: 'paid' }, { $set: { status: 'pending', billingAddress: null } })
        throw error
    }
    return paid
}
