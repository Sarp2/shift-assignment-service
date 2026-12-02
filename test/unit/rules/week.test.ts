import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isoWeekKey, shiftHours } from '../../../src/rules/week.ts'
import { makeShift } from '../../helpers/factories.ts'

describe('shiftHours', () => {
    it('returns 8 for a 07:00–15:00 shift', () => {
        const shift = makeShift({
            start: '2026-11-02T07:00:00+01:00',
            end: '2026-11-02T15:00:00+01:00',
        })

        assert.equal(shiftHours(shift), 8)
    })

    it('counts a shift that crosses midnight', () => {
        const shift = makeShift({
            start: '2026-11-02T23:00:00+01:00',
            end: '2026-11-03T07:00:00+01:00',
        })

        assert.equal(shiftHours(shift), 8)
    })

    it('keeps decimal hours', () => {
        const shift = makeShift({
            start: '2026-11-02T08:00:00+01:00',
            end: '2026-11-02T15:30:00+01:00',
        })

        assert.equal(shiftHours(shift), 7.5)
    })

    it('returns 7 for a 22:00–06:00 night when clocks go forward in March', () => {
        const shift = makeShift({
            start: '2026-03-28T22:00:00+01:00',
            end: '2026-03-29T06:00:00+02:00',
        })

        assert.equal(shiftHours(shift), 7)
    })

    it('returns 9 for a 22:00–06:00 night when clocks go back in October', () => {
        const shift = makeShift({
            start: '2026-10-24T22:00:00+02:00',
            end: '2026-10-25T06:00:00+01:00',
        })

        assert.equal(shiftHours(shift), 9)
    })
})

describe('isoWeekKey', () => {
    it('starts a new week on Monday 00:00', () => {
        const mondayMidnight = new Date('2026-11-02T00:00:00+01:00')

        assert.equal(isoWeekKey(mondayMidnight), '2026-W45')
    })

    it('keeps Sunday 23:59 in the previous week', () => {
        const sundayLate = new Date('2026-11-01T23:59:00+01:00')

        assert.equal(isoWeekKey(sundayLate), '2026-W44')
    })

    it('uses Amsterdam time, not UTC', () => {
        // Monday 00:30 in Amsterdam is still Sunday 23:30 in UTC.
        const mondayInAmsterdam = new Date('2026-11-01T23:30:00Z')

        assert.equal(isoWeekKey(mondayInAmsterdam), '2026-W45')
    })

    it('uses the ISO week year at the year boundary', () => {
        // Monday 29 Dec 2025 is the first day of ISO week 1 of 2026.
        const lateDecember = new Date('2025-12-29T10:00:00+01:00')

        assert.equal(isoWeekKey(lateDecember), '2026-W01')
    })
})
