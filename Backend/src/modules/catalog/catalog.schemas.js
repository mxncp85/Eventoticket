import Joi from 'joi'
import { paginationSchema } from '../../lib/pagination.js'
import { CATEGORIES } from './event.model.js'

const text = (min, max) => Joi.string().trim().min(min).max(max).prefs({ convert: true })

// Date ISO 8601 AVEC fuseau (Z ou +02:00). Sans fuseau, l'heure dépendrait du serveur.
const ISO_WITH_TZ = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/
const isoDate = Joi.string()
    .pattern(ISO_WITH_TZ)
    .custom((value, helpers) => {
        const date = new Date(value)
        return Number.isNaN(date.getTime()) ? helpers.error('any.invalid') : date
    })

const address = Joi.object({
    street: text(1, 200).required(),
    postalCode: Joi.string().pattern(/^\d{5}$/).required(),
    city: text(1, 100).required(),
})

const fields = {
    title: text(3, 120),
    description: text(1, 2000),
    category: Joi.string().valid(...CATEGORIES),
    venue: text(1, 120),
    address,
    startsAt: isoDate,
    endsAt: isoDate,
    priceInCents: Joi.number().integer().min(100).max(100_000), // de 1 € à 1 000 €
    capacity: Joi.number().integer().min(1).max(10_000),
}

const required = (schema) => schema.required()

export const createEventSchema = Joi.object(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, required(v)])))

export const updateEventSchema = Joi.object({
    ...fields,
    status: Joi.string().valid('draft', 'published'),
}).min(1)

export const listEventsSchema = Joi.object({
    ...paginationSchema,
    city: Joi.string().trim().min(1).max(100),
    category: Joi.string().valid(...CATEGORIES),
})

export const listMyEventsSchema = Joi.object(paginationSchema)