import mongoose from 'mongoose'

// Liste fixe définie côté serveur : pas de collection, pas de schéma dédié.
export const CATEGORIES = ['concert', 'party', 'festival', 'show', 'conference']

const addressSchema = new mongoose.Schema(
    {
        street: { type: String, required: true, maxlength: 200 },
        postalCode: { type: String, required: true, match: /^\d{5}$/ },
        city: { type: String, required: true, maxlength: 100 },
    },
    { _id: false },
)

const eventSchema = new mongoose.Schema(
    {
        // Pas de "ref" vers User : le catalogue ne dépend pas du module auth (futur découpage en services).
        organizerId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
        organizationName: { type: String, required: true, immutable: true },
        title: { type: String, required: true, minlength: 3, maxlength: 120 },
        description: { type: String, required: true, maxlength: 2000 },
        category: { type: String, required: true, enum: CATEGORIES },
        venue: { type: String, required: true, maxlength: 120 },
        address: { type: addressSchema, required: true },
        startsAt: { type: Date, required: true },
        endsAt: { type: Date, required: true },
        priceInCents: { type: Number, required: true, min: 100, max: 100_000 },
        capacity: { type: Number, required: true, min: 1, max: 10_000 },
        // Le stock : décrémenté par les réservations, rendu à l'abandon ou à l'expiration.
        availableSeats: { type: Number, required: true, min: 0 },
        status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    },
    { timestamps: true },
)

eventSchema.index({ status: 1, startsAt: 1 }) // liste publique
eventSchema.index({ organizerId: 1, startsAt: 1 }) // "mes événements"

export const EventModel = mongoose.model('Event', eventSchema)

const iso = (date) => date.toISOString().replace(/\.000Z$/, 'Z') // "2027-04-17T21:00:00Z", comme l'annexe C

// Vue publique : ni statut ni capacité.
export function serializePublicEvent(e) {
    return {
        id: String(e._id),
        title: e.title,
        organizationName: e.organizationName,
        description: e.description,
        category: e.category,
        venue: e.venue,
        address: { street: e.address.street, postalCode: e.address.postalCode, city: e.address.city },
        startsAt: iso(e.startsAt),
        endsAt: iso(e.endsAt),
        priceInCents: e.priceInCents,
        availableSeats: e.availableSeats,
        imageUrl: null, // bonus : image de l'événement
    }
}

// Vue organisateur : la vue publique + statut et capacité.
export const serializeOwnerEvent = (e) => ({ ...serializePublicEvent(e), status: e.status, capacity: e.capacity })