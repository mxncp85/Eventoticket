import { validate } from '../../middlewares/validate.js'
import { authenticate, requireRole } from '../auth/auth.middleware.js'
import { createEvent, getEvent, getMyEvent, listEvents, listMyEvents, updateEvent } from './catalog.controller.js'
import { createEventSchema, listEventsSchema, listMyEventsSchema, updateEventSchema } from './catalog.schemas.js'

export function registerCatalogRoutes(router) {
    const organizer = [authenticate, requireRole('organizer')]

    router.get('/events', validate(listEventsSchema, 'query'), listEvents)
    router.get('/events/:id', getEvent)
    router.post('/events', ...organizer, validate(createEventSchema), createEvent)
    router.patch('/events/:id', ...organizer, validate(updateEventSchema), updateEvent)
    router.get('/users/me/events', ...organizer, validate(listMyEventsSchema, 'query'), listMyEvents)
    router.get('/users/me/events/:id', ...organizer, getMyEvent)
}