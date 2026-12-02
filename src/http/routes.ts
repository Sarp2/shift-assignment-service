import type { FastifyInstance } from 'fastify'
import type { Pool } from '../db/pool.ts'
import { assignShiftToEmployee } from '../service/assign-shift.ts'
import { findEligibleEmployees } from '../service/eligible-employees.ts'
import { toShiftResponse } from './serialize.ts'

// Fastify validates the body against this schema and answers 400 before our code runs.
const assignBodySchema = {
    type: 'object',
    required: ['employeeId'],
    properties: { employeeId: { type: 'string', minLength: 1 } },
    additionalProperties: false,
} as const

// Routes stay thin: read the request, call a service, shape the response.
// Errors thrown by services are turned into status codes by errorHandler.
export function registerRoutes(app: FastifyInstance, pool: Pool) {
    app.post<{ Params: { id: string }; Body: { employeeId: string } }>(
        '/shifts/:id/assign',
        { schema: { body: assignBodySchema } },
        async (request) => {
            const shift = await assignShiftToEmployee(
                pool,
                request.params.id,
                request.body.employeeId,
            )
            return toShiftResponse(shift)
        },
    )

    app.get<{ Params: { id: string } }>('/shifts/:id/eligible-employees', async (request) => {
        return findEligibleEmployees(pool, request.params.id)
    })
}
