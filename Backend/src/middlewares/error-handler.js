import { STATUS_CODES } from 'node:http'
import { HttpError } from '../lib/http-error.js'

function sendProblem(ctx, status, { detail, errors, headers } = {}) {
    if (headers) ctx.set(headers)
    if (status === 401 && !ctx.response.get('WWW-Authenticate')) {
        ctx.set('WWW-Authenticate', 'Bearer')
    }
    ctx.status = status
    ctx.body = {
        type: 'about:blank',
        title: STATUS_CODES[status],
        status,
        ...(detail && { detail }),
        ...(errors && { errors }),
    }
    ctx.type = 'application/problem+json' // après ctx.body, sinon Koa remet application/json
}

export async function errorHandler(ctx, next) {
    try {
        await next()
        // Réponses d'erreur sans corps : route inconnue (404), méthode non prévue (405)...
        if (ctx.status >= 400 && ctx.body == null) sendProblem(ctx, ctx.status)
    } catch (err) {
        if (err instanceof HttpError) {
            return sendProblem(ctx, err.status, err)
        }
        if (err.code === 11000) {
            // Index unique MongoDB violé (ex. : e-mail déjà utilisé)
            return sendProblem(ctx, 409, { detail: 'Cette ressource existe déjà.' })
        }
        const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500
        if (status === 500) console.error(err) // la trace reste dans les logs du serveur
        // Jamais err.message ni err.stack envoyés au client
        sendProblem(ctx, status, { headers: status < 500 ? err.headers : undefined })
    }
}