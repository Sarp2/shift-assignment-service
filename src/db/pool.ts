import pg from 'pg'

export type Pool = pg.Pool
export type DbClient = pg.PoolClient

export function createPool(connectionString: string): Pool {
    return new pg.Pool({ connectionString })
}

// Runs `work` inside one transaction on one connection.
// Commits if `work` resolves, rolls back if it throws.
export async function withTransaction<T>(
    pool: Pool,
    work: (client: DbClient) => Promise<T>,
): Promise<T> {
    const client = await pool.connect()
    try {
        await client.query('BEGIN')
        const result = await work(client)
        await client.query('COMMIT')
        return result
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release()
    }
}
