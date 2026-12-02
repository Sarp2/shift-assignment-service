import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { restRule } from '../../../src/rules/rest.ts'
import { makeEmployee, makeShift } from '../../helpers/factories.ts'

const employee = makeEmployee()

// Existing shift used by most tests: Monday 07:00–15:00.
const s1 = makeShift({
    id: 's1',
    start: '2026-11-02T07:00:00+01:00',
    end: '2026-11-02T15:00:00+01:00',
})

describe('REST', () => {
    it('passes when the employee has no other shifts', () => {
        const shift = makeShift()

        const violation = restRule({ employee, shift, assignedShifts: [] })

        assert.equal(violation, null)
    })

    it('passes with exactly 11h rest after another shift', () => {
        const shift = makeShift({
            start: '2026-11-03T02:00:00+01:00',
            end: '2026-11-03T10:00:00+01:00',
        })

        const violation = restRule({ employee, shift, assignedShifts: [s1] })

        assert.equal(violation, null)
    })

    it('passes with exactly 11h rest before another shift', () => {
        const shift = makeShift({
            start: '2026-11-01T12:00:00+01:00',
            end: '2026-11-01T20:00:00+01:00',
        })

        const violation = restRule({ employee, shift, assignedShifts: [s1] })

        assert.equal(violation, null)
    })

    it('fails when the new shift starts too soon after another', () => {
        const shift = makeShift({
            start: '2026-11-02T23:00:00+01:00',
            end: '2026-11-03T07:00:00+01:00',
        })

        const violation = restRule({ employee, shift, assignedShifts: [s1] })

        assert.deepEqual(violation, {
            rule: 'REST',
            message: 'Less than 11h rest: 8h after s1 (2026-11-02 07:00–15:00)',
        })
    })

    it('fails when the new shift ends too soon before another', () => {
        const shift = makeShift({
            start: '2026-11-01T15:00:00+01:00',
            end: '2026-11-01T23:00:00+01:00',
        })

        const violation = restRule({ employee, shift, assignedShifts: [s1] })

        assert.deepEqual(violation, {
            rule: 'REST',
            message: 'Less than 11h rest: 8h before s1 (2026-11-02 07:00–15:00)',
        })
    })

    it('fails with just under 11h rest', () => {
        const shift = makeShift({
            start: '2026-11-03T01:30:00+01:00',
            end: '2026-11-03T09:30:00+01:00',
        })

        const violation = restRule({ employee, shift, assignedShifts: [s1] })

        assert.equal(
            violation?.message,
            'Less than 11h rest: 10.5h after s1 (2026-11-02 07:00–15:00)',
        )
    })

    it('fails when shifts overlap', () => {
        const shift = makeShift({
            start: '2026-11-02T14:00:00+01:00',
            end: '2026-11-02T22:00:00+01:00',
        })

        const violation = restRule({ employee, shift, assignedShifts: [s1] })

        assert.deepEqual(violation, {
            rule: 'REST',
            message: 'Less than 11h rest: no rest, overlaps s1 (2026-11-02 07:00–15:00)',
        })
    })

    it('lists every shift that is too close, before and after', () => {
        const later = makeShift({
            id: 's2',
            start: '2026-11-03T15:00:00+01:00',
            end: '2026-11-03T23:00:00+01:00',
        })
        const shift = makeShift({
            start: '2026-11-02T23:00:00+01:00',
            end: '2026-11-03T07:00:00+01:00',
        })

        const violation = restRule({ employee, shift, assignedShifts: [s1, later] })

        assert.equal(
            violation?.message,
            'Less than 11h rest: 8h after s1 (2026-11-02 07:00–15:00); 8h before s2 (2026-11-03 15:00–23:00)',
        )
    })

    it('counts real hours across a DST change, not clock hours', () => {
        // Clocks go back on 25 Oct: 20:00 to 06:00 looks like 10h but is really 11h.
        const evening = makeShift({
            start: '2026-10-24T12:00:00+02:00',
            end: '2026-10-24T20:00:00+02:00',
        })
        const shift = makeShift({
            start: '2026-10-25T06:00:00+01:00',
            end: '2026-10-25T14:00:00+01:00',
        })

        const violation = restRule({ employee, shift, assignedShifts: [evening] })

        assert.equal(violation, null)
    })
})
