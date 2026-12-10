import Joi from 'joi'
import { paginationSchema } from '../../lib/pagination.js'

export const listTicketsSchema = Joi.object({
    ...paginationSchema,
    period: Joi.string().valid('upcoming', 'past').default('upcoming'),
})
