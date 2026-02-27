import type { PostingDay } from '../types';

/** Default posting days: weekdays only */
export const DEFAULT_POSTING_DAYS: PostingDay[] = ['mon', 'tue', 'wed', 'thu', 'fri'];

/** Maps our PostingDay short codes to JS getDay() values (0=Sunday) */
const DAY_CODE_TO_JS_DAY: Record<PostingDay, number> = {
    sun: 0,
    mon: 1,
    tue: 2,
    wed: 3,
    thu: 4,
    fri: 5,
    sat: 6,
};

/**
 * Given a list of posting day codes and a count, returns the next `count`
 * calendar dates that fall on one of the configured posting days,
 * starting from today (inclusive).
 *
 * @param postingDays - Days of the week to post on (e.g. ['mon', 'wed', 'fri'])
 * @param count - How many posting dates to return
 * @param startFrom - Reference date (defaults to today)
 */
export function resolveNextPostingDates(
    postingDays: PostingDay[],
    count: number,
    startFrom: Date = new Date()
): Date[] {
    if (postingDays.length === 0) {
        // Fallback: consecutive days starting today
        return Array.from({ length: count }, (_, i) => {
            const d = new Date(startFrom);
            d.setDate(startFrom.getDate() + i);
            d.setHours(9, 0, 0, 0);
            return d;
        });
    }

    const allowedJsDays = new Set(postingDays.map(p => DAY_CODE_TO_JS_DAY[p]));
    const results: Date[] = [];
    const cursor = new Date(startFrom);
    cursor.setHours(9, 0, 0, 0);

    // Scan up to 60 days ahead to find the required number of posting slots
    for (let i = 0; i < 60 && results.length < count; i++) {
        const dayOfWeek = cursor.getDay();
        if (allowedJsDays.has(dayOfWeek)) {
            results.push(new Date(cursor));
        }
        cursor.setDate(cursor.getDate() + 1);
    }

    return results;
}

/**
 * Returns display labels for the posting slots.
 * E.g. "Segunda-feira, 03 Mar" or just the day name if no date.
 */
export function formatPostingDate(date: Date): string {
    return date.toLocaleDateString('pt-PT', {
        weekday: 'long',
        day: '2-digit',
        month: 'short',
    });
}
