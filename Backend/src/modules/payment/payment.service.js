import { HttpError } from '../../lib/http-error.js'

const ACCEPTED_CARD = '4242424242424242'
const REFUSED_CARD = '4000000000000002'

// Valide jusqu'à la fin du mois d'expiration (expiryMonth est 1..12).
function isExpired(card, now = new Date()) {
    const firstInstantAfterExpiry = new Date(Date.UTC(card.expiryYear, card.expiryMonth, 1))
    return firstInstantAfterExpiry <= now
}

// Paiement simulé : le numéro n'est jamais enregistré.
export function assertPaymentAccepted(card) {
    if (isExpired(card)) {
        throw new HttpError(400, 'Données invalides.', {
            errors: [{ field: 'card.expiryYear', message: 'Carte expirée.' }],
        })
    }
    if (card.number === REFUSED_CARD) throw new HttpError(402, 'Paiement refusé.')
    if (card.number !== ACCEPTED_CARD) {
        throw new HttpError(400, 'Données invalides.', {
            errors: [{ field: 'card.number', message: 'Carte de test inconnue.' }],
        })
    }
}
