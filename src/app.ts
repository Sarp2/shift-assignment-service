import Fastify, { type FastifyInstance } from 'fastify'
import type { Pool } from './db/pool.ts'
import { errorHandler } from './http/errors.ts'
import { registerRoutes } from './http/routes.ts'

// Builds the app without starting it. The pool is passed in, so integration tests
// can point the same app at the test database and call it with app.inject().
export function buildApp(options: { pool: Pool; logger?: boolean }): FastifyInstance {
    const app = Fastify({ logger: options.logger ?? false })
    app.setErrorHandler(errorHandler)
    registerRoutes(app, options.pool)
    return app
}
