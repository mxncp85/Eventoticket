import Joi from 'joi'

export const paginationSchema = {
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(20).default(20),
}

export const toPage = (data, { page, limit }, total) => ({
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
})