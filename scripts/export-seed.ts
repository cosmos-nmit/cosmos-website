/* Converts the local seed content into a Sanity import file, uploading local images.
   Run from site/:
     node --experimental-strip-types scripts/export-seed.ts
     npx sanity dataset import seed.ndjson production --replace
   Re-running with --replace is safe: document IDs are stable. */
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { settings, home, competitions, team, events, sponsors } from '../src/content/seed/core.ts';
import { posts } from '../src/content/seed/posts.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const gallery = JSON.parse(readFileSync(resolve(root, 'src/content/seed/gallery.json'), 'utf8'));

let k = 0;
const key = () => `k${(k++).toString(36)}`;
const fileUrl = (publicPath: string) => pathToFileURL(resolve(root, 'public', publicPath.replace(/^\//, ''))).href;
const image = (src: string, alt = '', extra: Record<string, unknown> = {}) => ({ _type: 'image', _sanityAsset: `image@${fileUrl(src)}`, alt, ...extra });
const ref = (id: string) => ({ _type: 'reference', _ref: id });
const withKeys = (blocks: any[] = []) =>
  blocks.map((b) => ({ ...b, _key: key(), ...(b.children ? { markDefs: b.markDefs ?? [], children: b.children.map((c: any) => ({ marks: [], ...c, _key: key() })) } : {}) }));
const member = (m: { name: string; role: string }) => ({ _type: 'member', _key: key(), name: m.name, role: m.role });

const docs: any[] = [];

docs.push({ _id: 'siteSettings', _type: 'siteSettings', ...settings, nav: settings.nav.map((n) => ({ _type: 'navItem', _key: key(), ...n })), brochureUrl: undefined, ogImage: image('/og-default.png', 'Team COSMOS: Student engineers, building robots for other worlds') });
docs.push({
  _id: 'homePage', _type: 'homePage', ...home,
  stats: home.stats.map((s) => ({ _type: 'stat', _key: key(), ...s })),
});
docs.push({ _id: 'author-team-cosmos', _type: 'author', name: 'Team COSMOS', role: 'Brand & Outreach' });

for (const a of gallery.albums) {
  const items = gallery.items.filter((i: any) => i.album === a.slug);
  docs.push({
    _id: `album-${a.slug}`, _type: 'album', title: a.title, slug: { _type: 'slug', current: a.slug },
    competition: a.slug === 'isdc27-build' ? ref('competition-isdc-2027') : undefined,
    items: items.map((i: any) =>
      i.type === 'video'
        ? { _type: 'galleryVideo', _key: key(), poster: image(`/media/gallery/${i.src}`, i.caption, { caption: i.caption, credit: i.credit }) }
        : { ...image(`/media/gallery/${i.src}`, i.caption, { caption: i.caption, credit: i.credit }), _key: key() }),
  });
}

for (const c of competitions) {
  docs.push({
    _id: `competition-${c.slug}`, _type: 'competition', name: c.name, shortName: c.shortName, slug: { _type: 'slug', current: c.slug },
    isNextMission: !!c.isNextMission, countdownTo: c.countdownTo, status: c.status, statusNote: c.statusNote, organiser: c.organiser, url: c.url,
    startDate: c.startDate, endDate: c.endDate, venue: c.venue, vehicle: c.vehicle, summary: c.summary, results: c.results ?? [],
    body: withKeys(c.body), album: c.albumSlug ? ref(`album-${c.albumSlug}`) : undefined, page: c.page,
  });
}

for (const p of posts) {
  docs.push({
    _id: `post-${p.slug}`, _type: 'post', title: p.title, slug: { _type: 'slug', current: p.slug }, excerpt: p.excerpt,
    cover: image(p.cover.src, p.cover.alt), body: withKeys(p.body), author: ref('author-team-cosmos'),
    publishedAt: new Date(p.publishedAt).toISOString(), tags: p.tags, featured: !!p.featured, buildWeek: p.buildWeek, subsystem: p.subsystem,
  });
}

for (const e of events) {
  const albumId = e.albumSlug ? `album-${e.albumSlug}` : undefined;
  docs.push({ _id: `event-${e.slug}`, _type: 'event', name: e.name, slug: { _type: 'slug', current: e.slug }, isoDate: e.isoDate, date: e.date, upcoming: !!e.upcoming, metric: e.metric, metricLabel: e.metricLabel, summary: e.summary, album: albumId ? ref(albumId) : undefined });
}

docs.push({
  _id: 'teamPage', _type: 'teamPage',
  advisor: member(team.advisor), captain: member(team.captain), vice: member(team.vice),
  groups: team.groups.map((g) => ({ _type: 'group', _key: key(), name: g.name, members: g.members.map(member) })),
});

sponsors.forEach((s, i) => docs.push({ _id: `sponsor-${s.name.toLowerCase()}`, _type: 'sponsor', name: s.name, tier: s.tier, url: s.url, order: i + 1 }));

const out = resolve(root, 'seed.ndjson');
writeFileSync(out, docs.map((d) => JSON.stringify(d)).join('\n') + '\n');
console.log(`Wrote ${docs.length} documents to ${out}`);
