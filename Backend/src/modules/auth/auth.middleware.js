import { HttpError } from '../../lib/http-error.js'
import { verifyAccessToken } from './auth.service.js'

// Exige un jeton d'accès valide ; pose ctx.state.auth = { userId, role }
export async function authenticate(ctx, next) {
    const [scheme, token] = ctx.get('Authorization').split(' ')
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
        throw new HttpError(401, 'Jeton d’accès absent.')
    }
    let payload
    try {
        payload = verifyAccessToken(token)
    } catch {
        throw new HttpError(401, 'Jeton d’accès invalide ou expiré.', {
            headers: { 'WWW-Authenticate': 'Bearer error="invalid_token"' },
        })
    }
    ctx.state.auth = { userId: payload.sub, role: payload.role, organizationName: payload.org }
    await next()
}

// À placer APRÈS authenticate
export const requireRole = (role) => async (ctx, next) => {
    if (ctx.state.auth.role !== role) throw new HttpError(403, 'Rôle insuffisant.')
    await next()
}