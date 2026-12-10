import Joi from 'joi'

const name = Joi.string().trim().min(1).max(50).prefs({ convert: true })
const email = Joi.string()
    .trim()
    .lowercase()
    .max(254)
    .email({ tlds: { allow: false } }) // sinon "@eventoticket.test" est refusé (TLD inconnu)
    .prefs({ convert: true })

export const registerSchema = Joi.object({
    firstName: name.required(),
    lastName: name.required(),
    email: email.required(),
    password: Joi.string().min(12).max(128).required(),
    role: Joi.string().valid('user', 'organizer').default('user'),
    organizationName: Joi.when('role', {
        is: 'organizer',
        then: Joi.string().trim().min(2).max(100).prefs({ convert: true }).required(),
        otherwise: Joi.forbidden(),
    }),
})

export const loginSchema = Joi.object({
    email: email.required(),
    password: Joi.string().max(128).required(), // pas de minimum : un mot de passe faux répond 401, pas 400
})