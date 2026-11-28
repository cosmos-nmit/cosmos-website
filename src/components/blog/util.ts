/* Mission Log helpers shared by the blog pages and components (server-side only). */
import type { Img, Post } from '@/lib/types';
import { imgSrcset, imgUrl } from '@/lib/content';
import { drone } from '@/content/seed/drone';

export const TOTAL_WEEKS = 21;
export const NEW_DAYS = 14;

const TZ = 'Asia/Kolkata';

/** "24 NOV 2026" for mono stamps. */
export const stampDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: TZ })
    .format(new Date(iso))
    .replace('Sept', 'Sep')
    .toUpperCase();

/** "24 November 2026" for prose. */
export const longDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }).format(new Date(iso));

export const pad3 = (n: number) => String(n).padStart(3, '0');
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** LOG numbers: chronological index, oldest post = 001. */
export function logNumbers(posts: Post[]): Map<string, number> {
  const asc = [...posts].sort((a, b) => +new Date(a.publishedAt) - +new Date(b.publishedAt));
  return new Map(asc.map((p, i) => [p.slug, i + 1]));
}

export const isNew = (iso: string, now = Date.now()) => now - +new Date(iso) < NEW_DAYS * 86400000 && now >= +new Date(iso);

export function stamp(post: Post, logNo: number): string {
  return [`LOG ${pad3(logNo)}`, post.buildWeek ? `WEEK ${pad2(post.buildWeek)} / ${TOTAL_WEEKS}` : null, stampDate(post.publishedAt)]
    .filter(Boolean)
    .join(' · ');
}

/** srcset for covers. Seed gallery images ship a -800 rendition next to the 1400 px original. */
export function coverSrcset(img: Img): string | undefined {
  const s = imgSrcset(img);
  if (s) return s;
  const m = img.src.match(/^(\/media\/gallery\/[\w-]+)\.jpg$/);
  return m ? `${m[1]}-800.jpg 800w, ${img.src} ${img.w}w` : undefined;
}
export const coverSrc = (img: Img, w = 1200) => imgUrl(img, w);

/** Related posts: shared tags weigh most, then build-week proximity. */
export function related(post: Post, all: Post[], n = 3): Post[] {
  return all
    .filter((p) => p.slug !== post.slug)
    .map((p) => {
      const shared = p.tags.filter((t) => post.tags.includes(t)).length;
      const wk = post.buildWeek && p.buildWeek ? Math.abs(post.buildWeek - p.buildWeek) : 99;
      const score = shared * 3 + (wk <= 1 ? 3 : wk <= 3 ? 2 : wk <= 6 ? 1 : 0);
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || +new Date(b.p.publishedAt) - +new Date(a.p.publishedAt))
    .slice(0, n)
    .map((x) => x.p);
}

export const tagSlug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The build-plan phase a week belongs to (critical/active phases win over parallel "float" work). */
export function phaseFor(week: number) {
  const cover = drone.timeline.filter((p) => week >= p.s && week <= p.e);
  return cover.find((p) => p.state !== 'float') ?? cover[0];
}
