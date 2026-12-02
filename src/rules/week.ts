import { DateTime } from 'luxon'
import type { Shift } from '../domain/types.ts'

export const TIMEZONE = 'Europe/Amsterdam'

const MS_PER_HOUR = 60 * 60 * 1000

// Real elapsed time, so a night shift during a DST change counts as 7h or 9h, not 8h.
export function shiftHours(shift: Pick<Shift, 'start' | 'end'>): number {
    return (shift.end.getTime() - shift.start.getTime()) / MS_PER_HOUR
}

// The ISO week (Monday to Sunday) a moment falls in, in Amsterdam time. Example: "2026-W45".
// Uses weekYear, not the calendar year, because ISO week 1 can start in late December.
export function isoWeekKey(moment: Date): string {
    const local = DateTime.fromJSDate(moment, { zone: TIMEZONE })
    const week = String(local.weekNumber).padStart(2, '0')
    return `${local.weekYear}-W${week}`
}
