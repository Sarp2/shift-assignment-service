import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { findShiftById } from '../../src/db/shifts.ts'
import { useTestApp } from '../helpers/db.ts'

const { app, pool } = useTestApp()

function assign(shiftId: string, body: object) {
    return app.inject({ method: 'POST', url: `/shifts/${shiftId}/assign`, payload: body })
}

describe('POST /shifts/:id/assign', () => {
    it('returns 200 with the updated shift', async () => {
        const response = await assign('s5', { employeeId: 'e2' })

        assert.equal(response.statusCode, 200)
        assert.deepEqual(response.json(), {
            id: 's5',
            start: '2026-11-03T15:00:00+01:00',
            end: '2026-11-03T23:00:00+01:00',
            requiredSkill: 'care',
            assignedEmployeeId: 'e2',
        })
    })

    it('saves the assignment in the database', async () => {
        await assign('s5', { employeeId: 'e2' })

        const shift = await findShiftById(pool, 's5')
        assert.equal(shift?.assignedEmployeeId, 'e2')
    })

    it('returns 404 when the shift does not exist', async () => {
        const response = await assign('nope', { employeeId: 'e2' })

        assert.equal(response.statusCode, 404)
        assert.deepEqual(response.json(), { error: 'Shift nope not found' })
    })

    it('returns 404 when the employee does not exist', async () => {
        const response = await assign('s5', { employeeId: 'nope' })

        assert.equal(response.statusCode, 404)
        assert.deepEqual(response.json(), { error: 'Employee nope not found' })
    })

    it('returns 409 when the shift is already assigned', async () => {
        const response = await assign('s1', { employeeId: 'e2' })

        assert.equal(response.statusCode, 409)
        assert.deepEqual(response.json(), { error: 'Shift s1 is already assigned' })
    })

    it('returns 422 with every violated rule', async () => {
        // Daan has s4 on Tuesday 07:00 and an 8h contract.
        const response = await assign('s2', { employeeId: 'e3' })

        assert.equal(response.statusCode, 422)
        assert.deepEqual(response.json(), {
            violations: [
                {
                    rule: 'REST',
                    message: 'Less than 11h rest: 9h before s4 (2026-11-03 07:00–15:00)',
                },
                {
                    rule: 'CONTRACT_HOURS',
                    message: 'Would bring week total to 16h, contract is 8h',
                },
            ],
        })
    })

    it('does not save the assignment when a rule fails', async () => {
        await assign('s2', { employeeId: 'e3' })

        const shift = await findShiftById(pool, 's2')
        assert.equal(shift?.assignedEmployeeId, null)
    })

    it('returns 400 when employeeId is missing', async () => {
        const response = await assign('s5', {})

        assert.equal(response.statusCode, 400)
    })

    it('lets only one of two overlapping assignments for the same employee win', async () => {
        // Two planners assign Bram to overlapping shifts at the same moment.
        await pool.query(
            `INSERT INTO shifts (id, start_at, end_at, required_skill)
             VALUES ('x1', '2026-11-03T16:00:00+01:00', '2026-11-03T22:00:00+01:00', 'care')`,
        )

        const responses = await Promise.all([
            assign('s5', { employeeId: 'e2' }),
            assign('x1', { employeeId: 'e2' }),
        ])

        const statuses = responses.map((r) => r.statusCode).sort()
        assert.deepEqual(statuses, [200, 422])
    })
})
