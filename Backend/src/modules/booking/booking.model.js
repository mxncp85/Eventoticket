import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema(
    {
        street: { type: String, required: true, maxlength: 200 },
        postalCode: { type: String, required: true, match: /^\d{5}$/ },
        city: { type: String, required: true, maxlength: 100 },
    },
    { _id: false },
)

// Copie figée au moment de la réservation : le reçu ne change pas si l'événement est modifié ensuite.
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

const bookingSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
        eventId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
        event: { type: eventSnapshotSchema, required: true },
        quantity: { type: Number, required: true, min: 1, max: 10 },
        unitPriceInCents: { type: Number, required: true, min: 0 },
        totalInCents: { type: Number, required: true, min: 0 },
        status: { type: String, enum: ['pending', 'paid', 'released', 'expired'], default: 'pending' },
        billingAddress: { type: addressSchema, default: null },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true },
)

// Une seule réservation en attente par acheteur et par événement.
bookingSchema.index(
    { userId: 1, eventId: 1 },
    { unique: true, partialFilterExpression: { status: 'pending' } },
)
bookingSchema.index({ status: 1, expiresAt: 1 })

export const BookingModel = mongoose.model('Booking', bookingSchema)

const iso = (date) => new Date(date).toISOString().replace(/\.000Z$/, 'Z')

export function snapshotEvent(event) {
    return {
        id: String(event._id),
        title: event.title,
        venue: event.venue,
        address: {
            street: event.address.street,
            postalCode: event.address.postalCode,
            city: event.address.city,
        },
        startsAt: event.startsAt,
        endsAt: event.endsAt,
    }
}

export function serializeBooking(booking) {
    return {
        id: String(booking._id),
        event: {
            id: booking.event.id,
            title: booking.event.title,
            venue: booking.event.venue,
            address: {
                street: booking.event.address.street,
                postalCode: booking.event.address.postalCode,
                city: booking.event.address.city,
            },
            startsAt: iso(booking.event.startsAt),
            endsAt: iso(booking.event.endsAt),
        },
        quantity: booking.quantity,
        unitPriceInCents: booking.unitPriceInCents,
        totalInCents: booking.totalInCents,
        status: booking.status,
        billingAddress: booking.billingAddress
            ? {
                  street: booking.billingAddress.street,
                  postalCode: booking.billingAddress.postalCode,
                  city: booking.billingAddress.city,
              }
            : null,
        createdAt: iso(booking.createdAt),
        expiresAt: iso(booking.expiresAt),
    }
}
