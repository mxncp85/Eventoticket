import { STATUS_CODES } from 'node:http'

export class HttpError extends Error {
    constructor(status, detail, { headers = {}, errors } = {}) {
        super(detail ?? STATUS_CODES[status])
        this.status = status
        this.detail = detail
        this.headers = headers
        this.errors = errors
    }
}