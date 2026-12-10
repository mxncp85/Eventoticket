import Joi from 'joi'
import { paginationSchema } from '../../lib/pagination.js'

const text = (min, max) => Joi.string().trim().min(min).max(max).prefs({ convert: true })

const address = Joi.object({
    street: text(1, 200).required(),
    postalCode: Joi.string().pattern(/^\d{5}$/).required(),
    city: text(1, 100).required(),
})

export const createBookingSchema = Joi.object({
    quantity: Joi.number().integer().min(1).max(10).required(),
})

export const paymentSchema = Joi.object({
    billingAddress: address.required(),
    card: Joi.object({
        holderName: text(1, 100).required(),
        number: Joi.string().valid('4242424242424242', '4000000000000002').required(),
        expiryMonth: Joi.number().integer().min(1).max(12).required(),
        expiryYear: Joi.number().integer().min(2000).max(2100).required(),
        cvc: Joi.string().pattern(/^\d{3}$/).required(),
    }).required(),
})

export const listMyBookingsSchema = Joi.object({
    ...paginationSchema,
    status: Joi.string().valid('pending', 'paid', 'released', 'expired'),
    eventId: Joi.string().pattern(/^[0-9a-f]{24}$/i),
})
