import type { Employee } from '../domain/types.ts'
import type { Db } from './pool.ts'

type EmployeeRow = {
    id: string
    name: string
    contract_hours_per_week: string // pg returns numeric as a string to keep precision
    skills: string[]
}

function toEmployee(row: EmployeeRow): Employee {
    return {
        id: row.id,
        name: row.name,
        contractHoursPerWeek: Number(row.contract_hours_per_week),
        skills: row.skills,
    }
}

// `forUpdate` locks the employee row until the transaction ends. Assign uses it so
// two planners assigning the same employee at the same time are handled one by one.
export async function findEmployeeById(
    db: Db,
    id: string,
    options = { forUpdate: false },
): Promise<Employee | null> {
    const lock = options.forUpdate ? 'FOR UPDATE' : ''
    const { rows } = await db.query<EmployeeRow>(`SELECT * FROM employees WHERE id = $1 ${lock}`, [
        id,
    ])
    return rows[0] ? toEmployee(rows[0]) : null
}

export async function findEmployeesWithSkill(db: Db, skill: string): Promise<Employee[]> {
    const { rows } = await db.query<EmployeeRow>(
        'SELECT * FROM employees WHERE $1 = ANY (skills) ORDER BY id',
        [skill],
    )
    return rows.map(toEmployee)
}
