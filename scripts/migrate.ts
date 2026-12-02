import { readFile } from 'node:fs/promises'
import { config } from '../src/config.ts'
import { createPool, type Pool } from '../src/db/pool.ts'

const schemaFile = new URL('../sql/schema.sql', import.meta.url)

// Exported so integration tests can prepare the test database the same way.
export async function migrate(pool: Pool, options = { reset: false }): Promise<void> {
    if (options.reset) {
        await pool.query('DROP TABLE IF EXISTS shifts, employees')
    }
    await pool.query(await readFile(schemaFile, 'utf8'))
}

if (import.meta.main) {
    const reset = process.argv.includes('--reset')
    const pool = createPool(config.databaseUrl)
    try {
        await migrate(pool, { reset })
        console.log(reset ? 'Tables dropped and recreated.' : 'Tables created.')
    } finally {
        await pool.end()
    }
}
