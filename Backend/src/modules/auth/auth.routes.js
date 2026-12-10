import { validate } from '../../middlewares/validate.js'
import { authenticate } from './auth.middleware.js'
import { getMe, login, logout, refreshAccessToken, register } from './auth.controller.js'
import { loginSchema, registerSchema } from './auth.schemas.js'

export function registerAuthRoutes(router) {
    router.post('/users', validate(registerSchema), register)
    router.post('/tokens', validate(loginSchema), login)
    router.post('/access-tokens', refreshAccessToken)
    router.delete('/tokens', logout)
    router.get('/users/me', authenticate, getMe)
}