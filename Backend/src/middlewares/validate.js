import { HttpError } from '../lib/http-error.js'

// source : 'body' | 'query' | 'params'. Résultat dans ctx.state[source].
export function validate(schema, source = 'body') {
    return async (ctx, next) => {
        const input = source === 'body' ? ctx.request.body : source === 'query' ? ctx.query : ctx.params
        const { error, value } = schema.validate(input, {
            abortEarly: false,
            allowUnknown: false, // champ non prévu => 400
            convert: source !== 'body', // une query string est toujours du texte : "2" => 2. Le JSON est déjà typé : pas de conversion.
            errors: { wrap: { label: false } },
        })
        if (error) {
            const errors = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }))
            throw new HttpError(400, 'Données invalides.', { errors })
        }
        ctx.state[source] = value
        await next()
    }
}