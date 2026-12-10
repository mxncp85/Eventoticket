import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
    {
        firstName: { type: String, required: true, trim: true, maxlength: 50 },
        lastName: { type: String, required: true, trim: true, maxlength: 50 },
        // lowercase + unique : "Alice@x.fr" et "alice@x.fr" sont le même compte
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        passwordHash: { type: String, required: true },
        role: { type: String, enum: ['user', 'organizer'], required: true, immutable: true },
        organizationName: { type: String, trim: true, maxlength: 100 },
    },
    { timestamps: true },
)

export const User = mongoose.model('User', userSchema)

// Seule vue autorisée vers l'extérieur : jamais de passwordHash.
export function serializeUser(user) {
    return {
        id: String(user._id),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        ...(user.role === 'organizer' && { organizationName: user.organizationName }),
    }
}