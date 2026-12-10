import argon2 from 'argon2'
import jwt from 'jsonwebtoken'
import { config } from '../../config.js'
import { User } from './user.model.js'

export const REFRESH_COOKIE = 'refreshToken'
export const REFRESH_COOKIE_PATH = '/api/v1/access-tokens'
const ACCESS_TTL = '15m'
const REFRESH_TTL_SECONDS = 7 * 24 * 3600

// Haché factice : sert à dépenser le même temps de calcul quand l'e-mail n'existe pas.
const DUMMY_HASH = await argon2.hash('mot-de-passe-factice')

export async function createUser(data) {
    const passwordHash = await argon2.hash(data.password)
    return User.create({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        role: data.role,
        organizationName: data.organizationName,
        passwordHash,
    })
}

// Renvoie l'utilisateur, ou null. Même durée de calcul dans les deux cas.
export async function checkCredentials(email, password) {
    const user = await User.findOne({ email })
    const ok = await argon2.verify(user ? user.passwordHash : DUMMY_HASH, password)
    return user && ok ? user : null
}

export const signAccessToken = (user) =>
    jwt.sign(
        { type: 'access', role: user.role, ...(user.organizationName && { org: user.organizationName }) },
        config.jwtAccessSecret,
        { subject: String(user._id), expiresIn: ACCESS_TTL, algorithm: 'HS256' },
    )

export const signRefreshToken = (user) =>
    jwt.sign({ type: 'refresh' }, config.jwtRefreshSecret, {
        subject: String(user._id),
        expiresIn: REFRESH_TTL_SECONDS,
        algorithm: 'HS256',
    })

// Vérifie signature, algorithme, expiration ET type. Lance une erreur sinon.
function verify(token, secret, type) {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] })
    if (payload.type !== type) throw new Error('Mauvais type de jeton')
    return payload
}
export const verifyAccessToken = (token) => verify(token, config.jwtAccessSecret, 'access')
export const verifyRefreshToken = (token) => verify(token, config.jwtRefreshSecret, 'refresh')

export const cookieOptions = {
    httpOnly: true, // illisible par JavaScript (protège du vol par XSS)
    secure: true, // jamais envoyé en clair
    sameSite: 'strict', // jamais envoyé depuis un autre site
    path: REFRESH_COOKIE_PATH, // envoyé uniquement vers /access-tokens
}

export function setRefreshCookie(ctx, token) {
    ctx.cookies.secure = true // Koa refuse sinon un cookie Secure sur http://localhost
    ctx.cookies.set(REFRESH_COOKIE, token, { ...cookieOptions, maxAge: REFRESH_TTL_SECONDS * 1000 })
}

export function clearRefreshCookie(ctx) {
    ctx.cookies.secure = true
    ctx.cookies.set(REFRESH_COOKIE, null, cookieOptions) // valeur null => expiration dans le passé
}