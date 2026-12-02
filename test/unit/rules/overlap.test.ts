import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { overlapRule } from '../../../src/rules/overlap.ts'
import { makeEmployee, makeShift } from '../../helpers/factories.ts'

const employee = makeEmployee()

// Existing shift used by most tests: Monday 07:00–15:00.
const s1 = makeShift({
    id: 's1',
    start: '2026-11-02T07:00:00+01:00',
    end: '2026-11-02T15:00:00+01:00',
})

describe('OVERLAP', () => {
    it('passes when the employee has no other shifts', () => {
        const shift = makeShift()

        const violation = overlapRule({ employee, shift, assignedShifts: [] })

        assert.equal(violation, null)
    })

    it('passes when the new shift starts exactly when another ends', () => {
        const shift = makeShift({
            start: '2026-11-02T15:00:00+01:00',
            end: '2026-11-02T23:00:00+01:00',
        })

        const violation = overlapRule({ employee, shift, assignedShifts: [s1] })

        assert.equal(violation, null)
    })

    it('passes when the new shift ends exactly when another starts', () => {
        const shift = makeShift({
            start: '2026-11-01T23:00:00+01:00',
            end: '2026-11-02T07:00:00+01:00',
        })

        const violation = overlapRule({ employee, shift, assignedShifts: [s1] })

        assert.equal(violation, null)
    })

    it('fails when shifts overlap by one hour', () => {
        const shift = makeShift({
            start: '2026-11-02T14:00:00+01:00',
            end: '2026-11-02T22:00:00+01:00',
        })

        const violation = overlapRule({ employee, shift, assignedShifts: [s1] })

        assert.deepEqual(violation, {
            rule: 'OVERLAP',
            message: 'Overlaps shift s1 (2026-11-02 07:00–15:00)',
        })
    })

    it('fails when the new shift is inside another', () => {
        const shift = makeShift({
            start: '2026-11-02T09:00:00+01:00',
            end: '2026-11-02T12:00:00+01:00',
        })

        const violation = overlapRule({ employee, shift, assignedShifts: [s1] })

        assert.equal(violation?.rule, 'OVERLAP')
    })

    it('fails when the new shift fully covers another', () => {
        const shift = makeShift({
            start: '2026-11-02T06:00:00+01:00',
            end: '2026-11-02T16:00:00+01:00',
        })

        const violation = overlapRule({ employee, shift, assignedShifts: [s1] })

        assert.equal(violation?.rule, 'OVERLAP')
    })

    it('fails when a night shift crosses midnight into the new shift', () => {
        const night = makeShift({
            id: 's3',
            start: '2026-11-02T23:00:00+01:00',
            end: '2026-11-03T07:00:00+01:00',
        })
        const shift = makeShift({
            start: '2026-11-03T06:00:00+01:00',
            end: '2026-11-03T14:00:00+01:00',
        })

        const violation = overlapRule({ employee, shift, assignedShifts: [night] })

        assert.deepEqual(violation, {
            rule: 'OVERLAP',
            message: 'Overlaps shift s3 (2026-11-02 23:00–2026-11-03 07:00)',
        })
    })

    it('lists every overlapping shift in one violation', () => {
        const s2 = makeShift({
            id: 's2',
            start: '2026-11-02T15:00:00+01:00',
            end: '2026-11-02T23:00:00+01:00',
        })
        const shift = makeShift({
            start: '2026-11-02T12:00:00+01:00',
            end: '2026-11-02T18:00:00+01:00',
        })

        const violation = overlapRule({ employee, shift, assignedShifts: [s1, s2] })

        assert.deepEqual(violation, {
            rule: 'OVERLAP',
            message: 'Overlaps shifts s1 (2026-11-02 07:00–15:00), s2 (2026-11-02 15:00–23:00)',
        })
    })

    it('leaves non-overlapping shifts out of the message', () => {
        const nextDay = makeShift({
            id: 's9',
            start: '2026-11-03T07:00:00+01:00',
            end: '2026-11-03T15:00:00+01:00',
        })
        const shift = makeShift({
            start: '2026-11-02T14:00:00+01:00',
            end: '2026-11-02T22:00:00+01:00',
        })

        const violation = overlapRule({ employee, shift, assignedShifts: [s1, nextDay] })

        assert.equal(violation?.message, 'Overlaps shift s1 (2026-11-02 07:00–15:00)')
    })
})
