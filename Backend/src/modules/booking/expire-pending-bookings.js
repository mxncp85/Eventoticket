import { BookingModel } from './booking.model.js'
import { EventModel } from '../catalog/event.model.js'

// Appelée toutes les 30 secondes par src/scheduler.js, et avant chaque lecture
// pour que l'interface n'attende pas le prochain passage.
export async function expirePendingBookings(now = new Date()) {
    for (;;) {
        const booking = await BookingModel.findOneAndUpdate(
            { status: 'pending', expiresAt: { $lte: now } },
            { $set: { status: 'expired' } },
            { returnDocument: 'before' },
        )
        if (!booking?._id) return
        await EventModel.updateOne({ _id: booking.eventId }, { $inc: { availableSeats: booking.quantity } })
    }
}
