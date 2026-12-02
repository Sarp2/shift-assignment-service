import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
    assignedHoursInWeekOf,
    contractHoursRule,
    remainingHoursInWeekOf,
} from '../../../src/rules/contract-hours.ts'
import { makeEmployee, makeShift } from '../../helpers/factories.ts'

// 8h shifts in ISO week 2026-W45 (Mon 2 Nov – Sun 8 Nov).
const tuesday = makeShift({ start: '2026-11-03T07:00:00+01:00', end: '2026-11-03T15:00:00+01:00' })
const wednesday = makeShift({
    start: '2026-11-04T07:00:00+01:00',
    end: '2026-11-04T15:00:00+01:00',
})

// 8h shift in the next week, 2026-W46.
const nextMonday = makeShift({
    start: '2026-11-09T07:00:00+01:00',
    end: '2026-11-09T15:00:00+01:00',
})

describe('CONTRACT_HOURS', () => {
    it('passes when the week total stays under the contract', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 24 })

        const violation = contractHoursRule({
            employee,
            shift: wednesday,
            assignedShifts: [tuesday],
        })

        assert.equal(violation, null)
    })

    it('passes when the week total equals the contract exactly', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 16 })

        const violation = contractHoursRule({
            employee,
            shift: wednesday,
            assignedShifts: [tuesday],
        })

        assert.equal(violation, null)
    })

    it('fails when the week total exceeds the contract', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 8 })

        const violation = contractHoursRule({
            employee,
            shift: wednesday,
            assignedShifts: [tuesday],
        })

        assert.deepEqual(violation, {
            rule: 'CONTRACT_HOURS',
            message: 'Would bring week total to 16h, contract is 8h',
        })
    })

    it('fails when the shift alone exceeds the contract', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 4 })

        const violation = contractHoursRule({ employee, shift: wednesday, assignedShifts: [] })

        assert.equal(violation?.message, 'Would bring week total to 8h, contract is 4h')
    })

    it('ignores shifts in other weeks', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 8 })

        const violation = contractHoursRule({
            employee,
            shift: nextMonday,
            assignedShifts: [tuesday],
        })

        assert.equal(violation, null)
    })

    it('supports decimal contract hours', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 7.5 })

        const violation = contractHoursRule({ employee, shift: wednesday, assignedShifts: [] })

        assert.equal(violation?.message, 'Would bring week total to 8h, contract is 7.5h')
    })
})

describe('assignedHoursInWeekOf', () => {
    it('returns 0 when the employee has no shifts', () => {
        assert.equal(assignedHoursInWeekOf(wednesday, []), 0)
    })

    it('sums only the shifts in the same week', () => {
        const hours = assignedHoursInWeekOf(wednesday, [tuesday, nextMonday])

        assert.equal(hours, 8)
    })

    it('counts a Sunday night shift in the week it starts', () => {
        // Starts Sunday 8 Nov (W45), ends Monday 9 Nov (W46).
        const sundayNight = makeShift({
            start: '2026-11-08T23:00:00+01:00',
            end: '2026-11-09T07:00:00+01:00',
        })

        assert.equal(assignedHoursInWeekOf(wednesday, [sundayNight]), 8)
        assert.equal(assignedHoursInWeekOf(nextMonday, [sundayNight]), 0)
    })

    it('uses Amsterdam week boundaries, not UTC', () => {
        // Monday 9 Nov 00:30 in Amsterdam is still Sunday 23:30 in UTC.
        const earlyMonday = makeShift({
            start: '2026-11-08T23:30:00Z',
            end: '2026-11-09T07:30:00Z',
        })

        assert.equal(assignedHoursInWeekOf(nextMonday, [earlyMonday]), 8)
    })

    it('adds odd minutes without floating-point drift', () => {
        // Three 20-minute shifts are exactly 1h, not 0.9999999h.
        const twentyMinutes = (hour: string) =>
            makeShift({
                start: `2026-11-05T${hour}:00:00+01:00`,
                end: `2026-11-05T${hour}:20:00+01:00`,
            })

        const hours = assignedHoursInWeekOf(wednesday, [
            twentyMinutes('08'),
            twentyMinutes('10'),
            twentyMinutes('12'),
        ])

        assert.equal(hours, 1)
    })
})

describe('remainingHoursInWeekOf', () => {
    it('returns the full contract when nothing is assigned that week', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 24 })

        assert.equal(remainingHoursInWeekOf(employee, wednesday, [nextMonday]), 24)
    })

    it('subtracts the hours already assigned that week', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 24 })

        assert.equal(remainingHoursInWeekOf(employee, wednesday, [tuesday]), 16)
    })

    it('does not subtract the shift being checked', () => {
        const employee = makeEmployee({ contractHoursPerWeek: 8 })

        assert.equal(remainingHoursInWeekOf(employee, wednesday, []), 8)
    })

    it('keeps decimals exact', () => {
        // 7h20m assigned on a 24h contract leaves 16h40m = 16.67h.
        const employee = makeEmployee({ contractHoursPerWeek: 24 })
        const shift = makeShift({
            start: '2026-11-03T07:00:00+01:00',
            end: '2026-11-03T14:20:00+01:00',
        })

        assert.equal(remainingHoursInWeekOf(employee, wednesday, [shift]), 16.67)
    })
})
