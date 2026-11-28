/* Date helpers shared by the Home and ISDC'27 pages (used at build time in Astro frontmatter). */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parts(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return { y, m: m - 1, d };
}

/** "1–2 Feb 2027", "30 Jan – 2 Feb 2027" or "1 Feb 2027". */
export function fmtRange(start: string, end?: string): string {
  const a = parts(start);
  if (!end || end.slice(0, 10) === start.slice(0, 10)) return `${a.d} ${MONTHS[a.m]} ${a.y}`;
  const b = parts(end);
  if (a.y !== b.y) return `${a.d} ${MONTHS[a.m]} ${a.y} – ${b.d} ${MONTHS[b.m]} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${MONTHS[a.m]} – ${b.d} ${MONTHS[b.m]} ${b.y}`;
  return `${a.d}–${b.d} ${MONTHS[a.m]} ${a.y}`;
}

/** "1 February 2027" (for screen-reader copy). */
export function fmtLong(iso: string): string {
  const a = parts(iso);
  return `${a.d} ${MONTHS_LONG[a.m]} ${a.y}`;
}

/** "24 Nov 2026" from an ISO datetime. */
export function fmtShort(iso: string): string {
  const a = parts(iso);
  return `${a.d} ${MONTHS[a.m]} ${a.y}`;
}
