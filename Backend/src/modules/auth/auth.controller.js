import { HttpError } from '../../lib/http-error.js'
import { User, serializeUser } from './user.model.js'
import {
    REFRESH_COOKIE,
    checkCredentials,
    clearRefreshCookie,
    createUser,
    setRefreshCookie,
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
} from './auth.service.js'
import { assertLoginAllowed, clearLoginFailures, loginKey, recordLoginFailure } from './login-rate-limiter.js'

export async function register(ctx) {
    const user = await createUser(ctx.state.body) // e-mail déjà pris => erreur 11000 => 409 (gestionnaire d'erreurs)
    ctx.status = 201
    ctx.set('Location', '/api/v1/users/me')
    ctx.body = serializeUser(user)
}

export async function login(ctx) {
    const key = loginKey(ctx)
    assertLoginAllowed(key) // avant de vérifier quoi que ce soit : 429 si trop d'échecs
    const { email, password } = ctx.state.body
    const user = await checkCredentials(email, password)
    if (!user) {
        recordLoginFailure(key)
        throw new HttpError(401, 'Identifiants incorrects.') // même réponse : e-mail inconnu ou mot de passe faux
    }
    clearLoginFailures(key)
    setRefreshCookie(ctx, signRefreshToken(user))
    ctx.status = 201
    ctx.body = { accessToken: signAccessToken(user) }
}

export async function refreshAccessToken(ctx) {
    const token = ctx.cookies.get(REFRESH_COOKIE)
    if (!token) throw new HttpError(401, 'Jeton de rafraîchissement absent.')
    let payload
    try {
        payload = verifyRefreshToken(token)
    } catch {
        throw new HttpError(401, 'Jeton de rafraîchissement invalide ou expiré.')
    }
    const user = await User.findById(payload.sub)
    if (!user) throw new HttpError(401, 'Jeton de rafraîchissement invalide.')
    ctx.status = 201
    ctx.body = { accessToken: signAccessToken(user) }
}

export async function logout(ctx) {
    clearRefreshCookie(ctx)
    ctx.status = 204
}

export async function getMe(ctx) {
    const user = await User.findById(ctx.state.auth.userId)
    if (!user) throw new HttpError(401, 'Compte introuvable.')
    ctx.body = serializeUser(user)
}