import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { useTestApp } from '../helpers/db.ts'

const { app } = useTestApp()

function eligible(shiftId: string) {
    return app.inject({ method: 'GET', url: `/shifts/${shiftId}/eligible-employees` })
}

describe('GET /shifts/:id/eligible-employees', () => {
    it('returns eligible employees with the most remaining hours first', async () => {
        const response = await eligible('s5')

        assert.equal(response.statusCode, 200)
        assert.deepEqual(response.json(), [
            { id: 'e2', name: 'Bram', remainingHours: 32 },
            { id: 'e1', name: 'Anna', remainingHours: 16 },
        ])
    })

    it('leaves out employees who would break a rule', async () => {
        // Daan has the skill, but s6 would bring him to 16h on an 8h contract.
        const response = await eligible('s6')

        const ids = response.json().map((e: { id: string }) => e.id)
        assert.deepEqual(ids, ['e1'])
    })

    it('returns an empty list when nobody is eligible', async () => {
        const response = await eligible('s2')

        assert.equal(response.statusCode, 200)
        assert.deepEqual(response.json(), [])
    })

    it('reflects assignments made before the request', async () => {
        // Anna takes s6 (Wed 07:00). s5 ends Tue 23:00, leaving her only 8h rest.
        await app.inject({
            method: 'POST',
            url: '/shifts/s6/assign',
            payload: { employeeId: 'e1' },
        })

        const response = await eligible('s5')

        assert.deepEqual(response.json(), [{ id: 'e2', name: 'Bram', remainingHours: 32 }])
    })

    it('returns 404 when the shift does not exist', async () => {
        const response = await eligible('nope')

        assert.equal(response.statusCode, 404)
        assert.deepEqual(response.json(), { error: 'Shift nope not found' })
    })

    it('returns 409 when the shift is already assigned', async () => {
        const response = await eligible('s1')

        assert.equal(response.statusCode, 409)
        assert.deepEqual(response.json(), { error: 'Shift s1 is already assigned' })
    })
})
