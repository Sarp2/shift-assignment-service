import { readFile } from 'node:fs/promises'
import { config } from '../src/config.ts'
import { createPool, type Pool, withTransaction } from '../src/db/pool.ts'

const seedFile = new URL('../sql/seed.json', import.meta.url)

type SeedData = {
    employees: { id: string; name: string; contractHoursPerWeek: number; skills: string[] }[]
    shifts: {
        id: string
        start: string
        end: string
        requiredSkill: string
        assignedEmployeeId: string | null
    }[]
}

// Replaces all data with the seed data, in one transaction.
// Exported so integration tests can reset the test database before each test.
export async function seed(pool: Pool): Promise<void> {
    const data: SeedData = JSON.parse(await readFile(seedFile, 'utf8'))

    await withTransaction(pool, async (client) => {
        await client.query('TRUNCATE shifts, employees')

        for (const e of data.employees) {
            await client.query(
                `INSERT INTO employees (id, name, contract_hours_per_week, skills)
                 VALUES ($1, $2, $3, $4)`,
                [e.id, e.name, e.contractHoursPerWeek, e.skills],
            )
        }

        for (const s of data.shifts) {
            await client.query(
                `INSERT INTO shifts (id, start_at, end_at, required_skill, assigned_employee_id)
                 VALUES ($1, $2, $3, $4, $5)`,
                [s.id, s.start, s.end, s.requiredSkill, s.assignedEmployeeId],
            )
        }
    })
}

if (import.meta.main) {
    const pool = createPool(config.databaseUrl)
    try {
        await seed(pool)
        console.log('Seed data loaded.')
    } finally {
        await pool.end()
    }
}
