import { after, before, beforeEach } from 'node:test'
import { migrate } from '../../scripts/migrate.ts'
import { seed } from '../../scripts/seed.ts'
import { buildApp } from '../../src/app.ts'
import { config } from '../../src/config.ts'
import { createPool } from '../../src/db/pool.ts'

// Sets up an integration test file against the test database (shifts_test, never the main one):
// - before all tests: fresh tables
// - before each test: the seed data again, so every test starts from the same state
// - after all tests: close the app and the database connections
export function useTestApp() {
    const pool = createPool(config.testDatabaseUrl)
    const app = buildApp({ pool })

    before(() => migrate(pool, { reset: true }))
    beforeEach(() => seed(pool))
    after(async () => {
        await app.close()
        await pool.end()
    })

    return { app, pool }
}
