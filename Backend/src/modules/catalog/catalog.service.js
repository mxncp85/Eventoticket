import { HttpError } from '../../lib/http-error.js'
import { EventModel } from './event.model.js'

const FROZEN_WHEN_PUBLISHED = ['startsAt', 'endsAt', 'venue', 'address']
const ADDRESS_KEYS = ['street', 'postalCode', 'city']

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const notFound = () => new HttpError(404, 'Événement introuvable.')

function sameValue(a, b) {
    if (a instanceof Date) return a.getTime() === new Date(b).getTime()
    if (typeof a === 'object') return ADDRESS_KEYS.every((k) => a[k] === b[k])
    return a === b
}

function assertDatesOrder(startsAt, endsAt) {
    if (endsAt <= startsAt) {
        throw new HttpError(400, 'Données invalides.', {
            errors: [{ field: 'endsAt', message: 'endsAt must be after startsAt' }],
        })
    }
}

async function page(filter, { page, limit }) {
    const [events, total] = await Promise.all([
        EventModel.find(filter)
            .sort({ startsAt: 1, _id: 1 }) // _id : ordre stable entre deux pages
            .skip((page - 1) * limit)
            .limit(limit),
        EventModel.countDocuments(filter),
    ])
    return { events, total }
}

export async function listPublished(query) {
    const filter = { status: 'published', endsAt: { $gt: new Date() } }
    if (query.category) filter.category = query.category
    if (query.city) filter['address.city'] = new RegExp(`^${escapeRegex(query.city)}$`, 'i')
    return page(filter, query)
}

export async function getPublished(id) {
    const event = await EventModel.findOne({ _id: id, status: 'published' })
    if (!event) throw notFound()
    return event
}

export function createEvent(auth, data) {
    assertDatesOrder(data.startsAt, data.endsAt)
    return EventModel.create({
        ...data,
        organizerId: auth.userId,
        organizationName: auth.organizationName,
        availableSeats: data.capacity,
        status: 'draft',
    })
}

export const listMine = (auth, query) => page({ organizerId: auth.userId }, query)

export async function getMine(auth, id) {
    const event = await EventModel.findOne({ _id: id, organizerId: auth.userId }) // la propriété est dans la requête
    if (!event) throw notFound()
    return event
}

export async function updateEvent(auth, id, patch) {
    const event = await getMine(auth, id)
    const now = new Date()
    // Un brouillon reste modifiable : la date de début n'est jugée qu'à la publication.
    if (event.status === 'published' && event.endsAt <= now) {
        throw new HttpError(409, 'Cet événement est passé.')
    }

    const { status, ...fields } = patch
    const published = event.status === 'published'
    const set = {}

    for (const [key, value] of Object.entries(fields)) {
        if (sameValue(value, event[key])) continue // valeur inchangée : rien à faire (le client peut renvoyer tout le formulaire)
        if (published && FROZEN_WHEN_PUBLISHED.includes(key)) {
            throw new HttpError(409, `Le champ ${key} ne peut plus être modifié après la publication.`)
        }
        set[key] = value
    }

    assertDatesOrder(set.startsAt ?? event.startsAt, set.endsAt ?? event.endsAt)

    if (status === 'draft' && published) throw new HttpError(409, 'Un événement publié ne revient pas en brouillon.')
    if (status === 'published' && !published) {
        if ((set.startsAt ?? event.startsAt) <= now) {
            throw new HttpError(409, 'La date de début est dépassée : publication impossible.')
        }
        set.status = 'published'
    }

    if (Object.keys(set).length === 0) return event

    // Mise à jour atomique : le filtre revérifie ce que l'on vient de lire.
    const filter = { _id: event._id, organizerId: auth.userId, status: event.status }
    const update = { $set: set }
    if (set.capacity !== undefined) {
        const delta = set.capacity - event.capacity
        if (event.availableSeats + delta < 0) {
            throw new HttpError(409, 'La capacité ne peut pas descendre sous les places vendues ou réservées.')
        }
        filter.capacity = event.capacity
        filter.availableSeats = { $gte: -delta } // une réservation arrivée entre-temps ferait échouer la mise à jour
        update.$inc = { availableSeats: delta }
    }

    const updated = await EventModel.findOneAndUpdate(filter, update, { returnDocument: 'after' })
    if (!updated) throw new HttpError(409, 'L’événement a changé entre-temps, réessayez.')
    return updated
}