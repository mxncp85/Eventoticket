import { HttpError } from '../../lib/http-error.js'

const WINDOW_MS = 60_000
const MAX_FAILURES = 5
const failures = new Map() // "ip|email" -> [horodatages des échecs]

const recent = (key, now) => (failures.get(key) ?? []).filter((t) => now - t < WINDOW_MS)

// Mémoire du processus : suffisant pour un seul serveur. Au découpage en services, il faudra un stockage partagé.
setInterval(() => {
    const now = Date.now()
    for (const key of failures.keys()) {
        const list = recent(key, now)
        list.length ? failures.set(key, list) : failures.delete(key)
    }
}, WINDOW_MS).unref()

export const loginKey = (ctx) => `${ctx.ip}|${ctx.state.body.email}`

export function assertLoginAllowed(key) {
    const now = Date.now()
    const list = recent(key, now)
    if (list.length >= MAX_FAILURES) {
        const retryAfter = Math.max(1, Math.ceil((list[0] + WINDOW_MS - now) / 1000))
        throw new HttpError(429, 'Trop de tentatives de connexion.', {
            headers: { 'Retry-After': String(retryAfter) },
        })
    }
}

export const recordLoginFailure = (key) => failures.set(key, [...recent(key, Date.now()), Date.now()])
export const clearLoginFailures = (key) => failures.delete(key)