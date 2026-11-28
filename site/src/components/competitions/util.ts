/* Competition helpers (server-side). */
import type { Competition, CompetitionStatus } from '@/lib/types';

export const STATUS_LABEL: Record<CompetitionStatus, string> = {
  upcoming: 'Upcoming',
  'in-progress': 'In progress',
  completed: 'Completed',
};

const TZ = 'Asia/Kolkata';
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: TZ }).format(new Date(iso));

/** "1–2 February 2027", "30 Jan – 2 Feb 2027", or a single date. */
export function dateRange(c: Pick<Competition, 'startDate' | 'endDate'>, month: 'long' | 'short' = 'long'): string {
  const s = new Date(c.startDate);
  if (!c.endDate || c.endDate === c.startDate) return fmt(c.startDate, { day: 'numeric', month, year: 'numeric' });
  const e = new Date(c.endDate);
  if (s.getUTCFullYear() !== e.getUTCFullYear())
    return `${fmt(c.startDate, { day: 'numeric', month, year: 'numeric' })} – ${fmt(c.endDate, { day: 'numeric', month, year: 'numeric' })}`;
  if (s.getUTCMonth() !== e.getUTCMonth())
    return `${fmt(c.startDate, { day: 'numeric', month })} – ${fmt(c.endDate, { day: 'numeric', month, year: 'numeric' })}`;
  return `${fmt(c.startDate, { day: 'numeric' })}–${fmt(c.endDate, { day: 'numeric', month, year: 'numeric' })}`;
}

/** "01 FEB 2027" */
export const stampDate = (iso: string) => fmt(iso, { day: '2-digit', month: 'short', year: 'numeric' }).replace('Sept', 'Sep').toUpperCase();

/** Sorted for the mission log: newest start date first. */
export const byDateDesc = (a: Competition, b: Competition) => +new Date(b.startDate) - +new Date(a.startDate);
