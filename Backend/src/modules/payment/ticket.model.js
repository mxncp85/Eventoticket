import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema(
    {
        street: { type: String, required: true },
        postalCode: { type: String, required: true },
        city: { type: String, required: true },
    },
    { _id: false },
)

const eventSnapshotSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },
        title: { type: String, required: true },
        venue: { type: String, required: true },
        address: { type: addressSchema, required: true },
        startsAt: { type: Date, required: true },
        endsAt: { type: Date, required: true },
    },
    { _id: false },
)

const ticketSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, required: true },
        bookingId: { type: mongoose.Schema.Types.ObjectId, required: true },
        code: { type: String, required: true, unique: true },
        holder: {
            firstName: { type: String, required: true },
            lastName: { type: String, required: true },
        },
        event: { type: eventSnapshotSchema, required: true },
    },
    { timestamps: true },
)

ticketSchema.index({ userId: 1, 'event.endsAt': 1 })

export const TicketModel = mongoose.model('Ticket', ticketSchema)

const iso = (date) => new Date(date).toISOString().replace(/\.000Z$/, 'Z')

export function serializeTicket(ticket) {
    return {
        id: String(ticket._id),
        code: ticket.code,
        bookingId: String(ticket.bookingId),
        holder: { firstName: ticket.holder.firstName, lastName: ticket.holder.lastName },
        event: {
            id: ticket.event.id,
            title: ticket.event.title,
            venue: ticket.event.venue,
            address: {
                street: ticket.event.address.street,
                postalCode: ticket.event.address.postalCode,
                city: ticket.event.address.city,
            },
            startsAt: iso(ticket.event.startsAt),
            endsAt: iso(ticket.event.endsAt),
        },
    }
}
