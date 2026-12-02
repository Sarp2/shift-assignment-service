import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { NotFoundError, RuleViolationError, ShiftAlreadyAssignedError } from '../domain/errors.ts'

// Maps business errors from the services to HTTP status codes, in one place.
export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
    if (error instanceof NotFoundError) {
        return reply.status(404).send({ error: error.message })
    }
    if (error instanceof ShiftAlreadyAssignedError) {
        return reply.status(409).send({ error: error.message })
    }
    if (error instanceof RuleViolationError) {
        return reply.status(422).send({ violations: error.violations })
    }
    // Fastify's own client errors: failed schema validation, malformed JSON, etc.
    if (error.statusCode !== undefined && error.statusCode < 500) {
        return reply.status(error.statusCode).send({ error: error.message })
    }

    request.log.error(error)
    return reply.status(500).send({ error: 'Internal server error' })
}
