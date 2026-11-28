/* Content API used by every page. It fetches from Sanity when configured, and otherwise
   (or when a query fails or returns nothing) falls back to the local seed content. */
import type { HomePage, SiteSettings, Competition, Post, PressMention, Album, GalleryItem, Team, EventItem, Sponsor, Img } from './types';
import { fetchSanity } from './sanity/client';
import * as Q from './sanity/queries';
import * as seed from '@/content/seed/core';
import { posts as seedPosts } from '@/content/seed/posts';
import galleryJson from '@/content/seed/gallery.json';

const or = <T>(v: T | null | undefined, fallback: T): T =>
  v == null || (Array.isArray(v) && v.length === 0) ? fallback : v;

/* ---------- settings ---------- */
export async function getSettings(): Promise<SiteSettings> {
  const s = await fetchSanity<SiteSettings>(Q.SETTINGS);
  const clean = Object.fromEntries(Object.entries(s ?? {}).filter(([, v]) => v != null));
  const merged = { ...seed.settings, ...clean } as SiteSettings;
  if (!merged.nav?.length) merged.nav = seed.settings.nav;
  if (!merged.memberCount) merged.memberCount = seed.settings.memberCount;
  return merged;
}

/* ---------- home page ---------- */
export async function getHome(): Promise<HomePage> {
  const h = await fetchSanity<Partial<HomePage>>(Q.HOME);
  const clean = Object.fromEntries(Object.entries(h ?? {}).filter(([, v]) => v != null && !(Array.isArray(v) && v.length === 0)));
  return { ...seed.home, ...clean, sections: { ...seed.home.sections, ...(h?.sections ?? {}) } } as HomePage;
}

/* ---------- competitions ---------- */
export async function getCompetitions(): Promise<Competition[]> {
  return or(await fetchSanity<Competition[]>(Q.COMPETITIONS), seed.competitions);
}
export async function getCompetition(slug: string): Promise<Competition | undefined> {
  const c = await fetchSanity<Competition>(Q.COMPETITION, { slug });
  return c ?? seed.competitions.find((x) => x.slug === slug);
}
/** The competition marked "Next mission" in /admin (drives the home-page card). */
export async function getNextMission(): Promise<Competition | undefined> {
  const all = await getCompetitions();
  return all.find((c) => c.isNextMission) ?? all.find((c) => c.status !== 'completed');
}

/* ---------- blog ---------- */
export async function getPosts(): Promise<Post[]> {
  const list = or(await fetchSanity<Post[]>(Q.POSTS), seedPosts);
  return [...list].sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
}
export async function getPost(slug: string): Promise<Post | undefined> {
  const p = await fetchSanity<Post>(Q.POST, { slug });
  return p ?? seedPosts.find((x) => x.slug === slug);
}
export async function getPress(): Promise<PressMention[]> {
  return or(await fetchSanity<PressMention[]>(Q.PRESS), seed.press);
}

/* ---------- gallery ---------- */
type SeedGallery = { albums: { slug: string; title: string }[]; items: (GalleryItem & { src: string; src800: string })[] };
const sg = galleryJson as unknown as SeedGallery;
const seedItems: GalleryItem[] = sg.items.map((i) => ({
  ...i,
  alt: i.caption ?? '',
  src: `/media/gallery/${i.src}`,
  src800: `/media/gallery/${i.src800}`,
}));
const seedAlbums: Album[] = sg.albums.map((a) => {
  const first = seedItems.find((i) => i.album === a.slug);
  return { ...a, cover: first };
});

export async function getAlbums(): Promise<Album[]> {
  return or(await fetchSanity<Album[]>(Q.ALBUMS), seedAlbums);
}
export async function getGalleryItems(): Promise<GalleryItem[]> {
  const rows = await fetchSanity<{ album: string; items: GalleryItem[] | null }[]>(Q.GALLERY_ITEMS);
  const flat = rows?.flatMap((r) => (r.items ?? []).map((i) => ({ ...i, album: r.album }))) ?? [];
  return or(flat, seedItems);
}

/* ---------- team, events, sponsors ---------- */
export async function getTeam(): Promise<Team> {
  return or(await fetchSanity<Team>(Q.TEAM), seed.team);
}
export async function getEvents(): Promise<EventItem[]> {
  return or(await fetchSanity<EventItem[]>(Q.EVENTS), seed.events);
}
export async function getSponsors(): Promise<Sponsor[]> {
  return or(await fetchSanity<Sponsor[]>(Q.SPONSORS), seed.sponsors);
}

/* ---------- images ---------- */
/** URL for an image at a given width. Sanity URLs get resized and served as AVIF/WebP automatically. */
export function imgUrl(img: Pick<Img, 'src' | 'sanity'> & { src800?: string }, width = 1200): string {
  if (img.sanity) return `${img.src}?w=${width}&auto=format&fit=max&q=78`;
  if (width <= 800 && img.src800) return img.src800;
  return img.src;
}
/** srcset string for responsive images. */
export function imgSrcset(img: Pick<Img, 'src' | 'sanity'> & { src800?: string }, widths = [480, 800, 1200, 1600]): string | undefined {
  if (img.sanity) return widths.map((w) => `${imgUrl(img, w)} ${w}w`).join(', ');
  if (img.src800) return `${img.src800} 800w, ${img.src} 1400w`;
  return undefined;
}
