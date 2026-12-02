import { DateTime } from 'luxon'
import type { Shift } from '../domain/types.ts'
import { MIN_REST_HOURS } from './rest.ts'
import { TIMEZONE } from './week.ts'

const MS_PER_HOUR = 60 * 60 * 1000

// The time range of existing shifts the rules need to see for this shift:
// - CONTRACT_HOURS needs every shift in the shift's ISO week (Amsterdam, Monday 00:00 to next Monday 00:00)
// - OVERLAP and REST need every shift within 11h before the start and 11h after the end
// The window covers both, so the database never loads shifts the rules would ignore.
export function ruleWindowFor(shift: Pick<Shift, 'start' | 'end'>): { from: Date; to: Date } {
    const weekStart = DateTime.fromJSDate(shift.start, { zone: TIMEZONE }).startOf('week')
    const weekEnd = weekStart.plus({ weeks: 1 })
    const restMs = MIN_REST_HOURS * MS_PER_HOUR

    const from = Math.min(weekStart.toMillis(), shift.start.getTime() - restMs)
    const to = Math.max(weekEnd.toMillis(), shift.end.getTime() + restMs)
    return { from: new Date(from), to: new Date(to) }
}
