import { validate } from '../../middlewares/validate.js'
import { authenticate } from '../auth/auth.middleware.js'
import { createBooking, getBooking, listMyBookings, payBooking, releaseBooking } from './booking.controller.js'
import { createBookingSchema, listMyBookingsSchema, paymentSchema } from './booking.schemas.js'

export function registerBookingRoutes(router) {
    router.post('/events/:id/bookings', authenticate, validate(createBookingSchema), createBooking)
    router.get('/bookings/:id', authenticate, getBooking)
    router.delete('/bookings/:id', authenticate, releaseBooking)
    router.post('/bookings/:id/payments', authenticate, validate(paymentSchema), payBooking)
    router.get('/users/me/bookings', authenticate, validate(listMyBookingsSchema, 'query'), listMyBookings)
}
