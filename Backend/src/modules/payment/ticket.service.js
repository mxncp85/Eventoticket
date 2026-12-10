import { randomBytes } from 'node:crypto'
import { HttpError } from '../../lib/http-error.js'
import { TicketModel } from './ticket.model.js'

export async function issueTickets(booking, user) {
    const tickets = Array.from({ length: booking.quantity }, () => ({
        userId: booking.userId,
        bookingId: booking._id,
        code: randomBytes(16).toString('hex'),
        holder: { firstName: user.firstName, lastName: user.lastName },
        event: booking.event,
    }))
    return TicketModel.insertMany(tickets)
}

export async function listMine(userId, { period, page, limit }) {
    const now = new Date()
    const filter = {
        userId,
        'event.endsAt': period === 'past' ? { $lte: now } : { $gt: now },
    }
    const sort = period === 'past' ? { 'event.startsAt': -1, _id: 1 } : { 'event.startsAt': 1, _id: 1 }
    const [tickets, total] = await Promise.all([
        TicketModel.find(filter)
            .sort(sort)
            .skip((page - 1) * limit)
            .limit(limit),
        TicketModel.countDocuments(filter),
    ])
    return { tickets, total }
}

export async function getMine(userId, id) {
    const ticket = await TicketModel.findOne({ _id: id, userId })
    if (!ticket) throw new HttpError(404, 'Billet introuvable.')
    return ticket
}
