import { defineField, defineType, defineArrayMember } from 'sanity';
import { imageFields } from './objects';

const TAGS = ['Build log', 'Events', 'Research', 'Outreach', "ISDC'27"];
const SUBSYSTEMS = ['Electrical & Electronics', 'Software', 'Mechanical', 'UAV Design', 'Life Sciences', 'Sponsorship & Finance', 'Brand & Outreach'];
const slugField = (source = 'title') =>
  defineField({ name: 'slug', type: 'slug', options: { source, maxLength: 80 }, validation: (r) => r.required() });

/* ---------- Site settings (singleton) ---------- */
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', initialValue: 'Team COSMOS' }),
    defineField({ name: 'tagline', type: 'string', description: 'The home-page headline' }),
    defineField({ name: 'description', type: 'text', rows: 3, description: 'Default meta description' }),
    defineField({ name: 'memberCount', title: 'Approximate number of members', type: 'number', description: 'Shown as "80+ members" on Home, About and Team', initialValue: 80, validation: (r) => r.integer().min(1) }),
    defineField({ name: 'email', type: 'string', validation: (r) => r.email() }),
    defineField({ name: 'instagram', type: 'url' }),
    defineField({ name: 'linkedin', type: 'url' }),
    defineField({ name: 'research', title: 'Research paper URL (DOI)', type: 'url' }),
    defineField({ name: 'hashtags', type: 'array', of: [{ type: 'string' }], options: { layout: 'tags' } }),
    defineField({ name: 'brochure', title: 'Sponsorship brochure (PDF)', type: 'file', options: { accept: 'application/pdf' } }),
    defineField({ name: 'ogImage', title: 'Default social image (1200 × 630)', type: 'image', fields: imageFields }),
    defineField({
      name: 'nav', title: 'Navigation menu', type: 'array',
      description: 'Menu items in the header, in order. Drag to reorder. Use paths like /gallery, or full URLs for external links.',
      of: [defineArrayMember({
        type: 'object', name: 'navItem',
        fields: [
          defineField({ name: 'label', type: 'string', validation: (r) => r.required().max(24) }),
          defineField({ name: 'href', title: 'Link', type: 'string', validation: (r) => r.required().custom((v) => !v || /^(\/|https?:\/\/)/.test(String(v)) || 'Start with / or https://') }),
        ],
        preview: { select: { title: 'label', subtitle: 'href' } },
      })],
      validation: (r) => r.max(12),
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
});

/* ---------- Home page (singleton) ---------- */
const cta = (name: string, title: string) => defineField({
  name, title, type: 'object', group: 'hero', options: { columns: 2 },
  fields: [
    defineField({ name: 'label', type: 'string', validation: (r) => r.required().max(28) }),
    defineField({ name: 'href', title: 'Link', type: 'string', validation: (r) => r.required() }),
  ],
});
export const homePage = defineType({
  name: 'homePage',
  title: 'Home page',
  type: 'document',
  groups: [{ name: 'hero', title: 'Hero', default: true }, { name: 'body', title: 'Sections' }, { name: 'banner', title: 'Announcement' }],
  fields: [
    defineField({ name: 'heroEyebrow', title: 'Small label above the headline', type: 'string', group: 'hero' }),
    defineField({ name: 'heroLede', title: 'Text under the headline', type: 'text', rows: 2, group: 'hero', description: 'The headline itself is the tagline in Site settings.' }),
    cta('primaryCta', 'Main button'),
    cta('secondaryCta', 'Second button'),
    defineField({ name: 'showNextMission', title: 'Show the "Next mission" card', type: 'boolean', group: 'hero', initialValue: true, description: 'The card shows the competition marked Next mission.' }),
    defineField({ name: 'statementNote', title: '"Who we are" second line', type: 'text', rows: 2, group: 'body' }),
    defineField({
      name: 'stats', title: 'Highlight numbers', type: 'array', group: 'body',
      description: 'Shown after the automatic members count. Keep it to three or four.',
      of: [defineArrayMember({
        type: 'object', name: 'stat',
        fields: [
          defineField({ name: 'value', type: 'number', validation: (r) => r.required() }),
          defineField({ name: 'suffix', type: 'string', description: 'e.g. "+", " kg"' }),
          defineField({ name: 'label', type: 'string', validation: (r) => r.required() }),
          defineField({ name: 'decimals', type: 'number', initialValue: 0, validation: (r) => r.integer().min(0).max(2) }),
        ],
        preview: { select: { v: 'value', s: 'suffix', l: 'label' }, prepare: ({ v, s, l }) => ({ title: `${v}${s ?? ''}`, subtitle: l }) },
      })],
      validation: (r) => r.max(5),
    }),
    defineField({
      name: 'sections', title: 'Show these sections', type: 'object', group: 'body', options: { columns: 2 },
      fields: [
        defineField({ name: 'spros', title: 'SPROS / ISDC teaser', type: 'boolean', initialValue: true }),
        defineField({ name: 'missionLog', title: 'Latest Mission Log posts', type: 'boolean', initialValue: true }),
        defineField({ name: 'sponsors', title: 'Sponsor strip', type: 'boolean', initialValue: true }),
        defineField({ name: 'join', title: 'Join / sponsor call to action', type: 'boolean', initialValue: true }),
      ],
    }),
    defineField({
      name: 'announcement', title: 'Announcement bar', type: 'object', group: 'banner',
      description: 'A one-line banner at the top of the home page, e.g. "Recruitment for 2027 is open".',
      fields: [
        defineField({ name: 'enabled', title: 'Show it', type: 'boolean', initialValue: false }),
        defineField({ name: 'text', type: 'string', validation: (r) => r.max(120) }),
        defineField({ name: 'href', title: 'Link (optional)', type: 'string' }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Home page' }) },
});

/* ---------- Mission Log ---------- */
export const author = defineType({
  name: 'author',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'role', type: 'string' }),
    defineField({ name: 'avatar', type: 'image', options: { hotspot: true }, fields: imageFields }),
  ],
  preview: { select: { title: 'name', subtitle: 'role', media: 'avatar' } },
});

export const post = defineType({
  name: 'post',
  title: 'Mission Log post',
  type: 'document',
  groups: [{ name: 'content', title: 'Content', default: true }, { name: 'meta', title: 'Details' }, { name: 'seo', title: 'SEO' }],
  fields: [
    defineField({ name: 'title', type: 'string', group: 'content', validation: (r) => r.required().max(110) }),
    slugField(),
    defineField({ name: 'excerpt', type: 'text', rows: 3, group: 'content', description: 'One or two sentences shown on cards and in the RSS feed', validation: (r) => r.required().max(240) }),
    defineField({ name: 'cover', type: 'image', group: 'content', options: { hotspot: true }, fields: imageFields, validation: (r) => r.required() }),
    defineField({ name: 'body', type: 'richText', group: 'content' }),
    defineField({ name: 'author', type: 'reference', to: [{ type: 'author' }], group: 'meta', validation: (r) => r.required() }),
    defineField({
      name: 'publishedAt', title: 'Publish date', type: 'datetime', group: 'meta',
      description: 'Set a future date to schedule the post. It appears after the next nightly rebuild on or after that date.',
      initialValue: () => new Date().toISOString(), validation: (r) => r.required(),
    }),
    defineField({ name: 'tags', type: 'array', group: 'meta', of: [{ type: 'string' }], options: { list: TAGS }, validation: (r) => r.min(1) }),
    defineField({ name: 'featured', title: 'Feature at the top of the Mission Log', type: 'boolean', group: 'meta', initialValue: false }),
    defineField({ name: 'buildWeek', title: "ISDC'27 build week (1–21)", type: 'number', group: 'meta', description: 'Places the post on the build-timeline scrubber', validation: (r) => r.integer().min(1).max(21) }),
    defineField({ name: 'subsystem', type: 'string', group: 'meta', options: { list: SUBSYSTEMS } }),
    defineField({ name: 'seo', type: 'seo', group: 'seo' }),
  ],
  orderings: [{ title: 'Newest first', name: 'publishedDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', date: 'publishedAt', media: 'cover' },
    prepare: ({ title, date, media }) => ({
      title, media,
      subtitle: date ? (new Date(date) > new Date() ? `Scheduled · ${new Date(date).toLocaleDateString()}` : new Date(date).toLocaleDateString()) : 'Draft',
    }),
  },
});

export const pressMention = defineType({
  name: 'pressMention',
  title: 'Press mention',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'outlet', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'url', type: 'url', validation: (r) => r.required() }),
    defineField({ name: 'date', type: 'date', validation: (r) => r.required() }),
  ],
  preview: { select: { title: 'title', subtitle: 'outlet' } },
});

/* ---------- Competitions ---------- */
export const competition = defineType({
  name: 'competition',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'shortName', title: 'Short name', type: 'string', description: "e.g. ISDC'27", validation: (r) => r.required() }),
    slugField('name'),
    defineField({
      name: 'isNextMission', title: 'Next mission', type: 'boolean', initialValue: false,
      description: 'Shows this competition in the home-page "Next mission" card and pins it on Competitions. Only one competition can be the next mission.',
      validation: (r) =>
        r.custom(async (value, ctx) => {
          if (!value) return true;
          const id = ctx.document?._id.replace(/^drafts\./, '');
          const client = ctx.getClient({ apiVersion: '2026-11-01' });
          const others = await client.fetch<number>(
            'count(*[_type == "competition" && isNextMission == true && !(_id in [$id, $draft])])',
            { id, draft: `drafts.${id}` },
          );
          return others === 0 || 'Another competition is already the next mission. Untick it there first.';
        }),
    }),
    defineField({ name: 'countdownTo', title: 'Countdown target', type: 'datetime', description: 'Date and time the countdown runs to (IST)', hidden: ({ document }) => !document?.isNextMission }),
    defineField({ name: 'status', type: 'string', options: { list: [{ title: 'Upcoming', value: 'upcoming' }, { title: 'In progress', value: 'in-progress' }, { title: 'Completed', value: 'completed' }], layout: 'radio' }, initialValue: 'upcoming', validation: (r) => r.required() }),
    defineField({ name: 'statusNote', title: 'Status note', type: 'string', description: 'e.g. "In fabrication", "Field testing"' }),
    defineField({ name: 'organiser', type: 'string' }),
    defineField({ name: 'url', title: 'Official website', type: 'url' }),
    defineField({ name: 'patch', title: 'Mission patch / logo', type: 'image', fields: imageFields }),
    defineField({ name: 'startDate', type: 'date', validation: (r) => r.required() }),
    defineField({ name: 'endDate', type: 'date' }),
    defineField({ name: 'venue', type: 'string' }),
    defineField({ name: 'vehicle', title: 'Drone / robot used', type: 'string' }),
    defineField({ name: 'summary', type: 'text', rows: 3, validation: (r) => r.required() }),
    defineField({ name: 'results', title: 'Results & awards', type: 'array', of: [{ type: 'string' }] }),
    defineField({ name: 'body', title: 'Write-up', type: 'richText' }),
    defineField({ name: 'album', title: 'Gallery album', type: 'reference', to: [{ type: 'album' }] }),
    defineField({ name: 'page', title: 'Showcase page', type: 'string', description: 'Path of a custom showcase page built by the web team, e.g. /isdc-2027. Leave empty to use the standard competition page.', validation: (r) => r.regex(/^\/[a-z0-9-/]*$/, { name: 'path' }) }),
  ],
  orderings: [{ title: 'Date, newest first', name: 'dateDesc', by: [{ field: 'startDate', direction: 'desc' }] }],
  preview: {
    select: { title: 'name', next: 'isNextMission', status: 'status', media: 'patch' },
    prepare: ({ title, next, status, media }) => ({ title, media, subtitle: `${next ? '★ Next mission · ' : ''}${status ?? ''}` }),
  },
});

/* ---------- Gallery ---------- */
export const album = defineType({
  name: 'album',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    slugField(),
    defineField({ name: 'date', type: 'date' }),
    defineField({ name: 'description', type: 'text', rows: 2 }),
    defineField({ name: 'competition', type: 'reference', to: [{ type: 'competition' }] }),
    defineField({ name: 'cover', type: 'image', options: { hotspot: true }, fields: imageFields, description: 'Defaults to the first photo' }),
    defineField({
      name: 'items', title: 'Photos and videos', type: 'array',
      description: 'Drag many photos in at once and drag to reorder. Large photos are resized and served as AVIF/WebP automatically, so upload originals.',
      options: { layout: 'grid' },
      of: [
        defineArrayMember({ type: 'image', options: { hotspot: true }, fields: imageFields }),
        defineArrayMember({
          name: 'galleryVideo', title: 'Video', type: 'object',
          fields: [
            defineField({ name: 'poster', title: 'Poster image', type: 'image', fields: imageFields, validation: (r) => r.required() }),
            defineField({ name: 'file', title: 'Video file (MP4, max 50 MB)', type: 'file', options: { accept: 'video/mp4' } }),
            defineField({ name: 'url', title: 'or YouTube URL', type: 'url' }),
          ],
          preview: { select: { media: 'poster', title: 'poster.caption' }, prepare: ({ media, title }) => ({ media, title: title || 'Video' }) },
        }),
      ],
    }),
  ],
  orderings: [{ title: 'Date, newest first', name: 'dateDesc', by: [{ field: 'date', direction: 'desc' }] }],
  preview: { select: { title: 'title', subtitle: 'date', media: 'cover' } },
});

/* ---------- Events, team, sponsors ---------- */
export const event = defineType({
  name: 'event',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    slugField('name'),
    defineField({ name: 'isoDate', title: 'Date', type: 'date', validation: (r) => r.required() }),
    defineField({ name: 'date', title: 'Date as shown', type: 'string', description: 'e.g. "9–10 Oct 2026" or "Early Jan 2027"', validation: (r) => r.required() }),
    defineField({ name: 'upcoming', type: 'boolean', initialValue: false }),
    defineField({ name: 'metric', title: 'Headline number', type: 'string', description: 'e.g. "300+"' }),
    defineField({ name: 'metricLabel', title: 'Number label', type: 'string', description: 'e.g. "participants"' }),
    defineField({ name: 'summary', type: 'text', rows: 3 }),
    defineField({ name: 'album', type: 'reference', to: [{ type: 'album' }] }),
  ],
  orderings: [{ title: 'Date, newest first', name: 'dateDesc', by: [{ field: 'isoDate', direction: 'desc' }] }],
  preview: { select: { title: 'name', subtitle: 'date' } },
});

export const teamPage = defineType({
  name: 'teamPage',
  title: 'Team',
  type: 'document',
  fields: [
    defineField({ name: 'advisor', title: 'Faculty advisor', type: 'member' }),
    defineField({ name: 'captain', title: 'Team captain', type: 'member' }),
    defineField({ name: 'vice', title: 'Vice captain', type: 'member' }),
    defineField({
      name: 'groups', title: 'Subsystems', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'group',
        fields: [defineField({ name: 'name', type: 'string', validation: (r) => r.required() }), defineField({ name: 'members', type: 'array', of: [{ type: 'member' }] })],
        preview: { select: { title: 'name', m: 'members' }, prepare: ({ title, m }) => ({ title, subtitle: `${m?.length ?? 0} members` }) },
      })],
    }),
  ],
  preview: { prepare: () => ({ title: 'Team' }) },
});

export const sponsor = defineType({
  name: 'sponsor',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'tier', type: 'string', options: { list: ['Platinum', 'Gold', 'Silver', 'Technical Partner'] }, validation: (r) => r.required() }),
    defineField({ name: 'logo', title: 'Official logo (SVG preferred)', type: 'image', fields: imageFields, description: "Use the file from the sponsor's brand kit. SVG or transparent PNG." }),
    defineField({ name: 'url', type: 'url' }),
    defineField({ name: 'order', title: 'Sort order', type: 'number', initialValue: 10 }),
  ],
  orderings: [{ title: 'Sort order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'name', subtitle: 'tier', media: 'logo' } },
});

/* ---------- Inbox (written by /api/contact, read-only in the Studio) ---------- */
export const contactMessage = defineType({
  name: 'contactMessage',
  title: 'Contact message',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', readOnly: true }),
    defineField({ name: 'email', type: 'string', readOnly: true }),
    defineField({ name: 'interest', type: 'string', readOnly: true }),
    defineField({ name: 'message', type: 'text', readOnly: true }),
    defineField({ name: 'submittedAt', title: 'Received', type: 'datetime', readOnly: true }),
    defineField({ name: 'status', type: 'string', options: { list: ['new', 'replied', 'archived'] }, initialValue: 'new' }),
  ],
  orderings: [{ title: 'Newest first', name: 'recv', by: [{ field: 'submittedAt', direction: 'desc' }] }],
  preview: { select: { title: 'name', subtitle: 'interest', d: 'submittedAt' }, prepare: ({ title, subtitle, d }) => ({ title, subtitle: `${subtitle ?? ''} · ${d ? new Date(d).toLocaleString() : ''}` }) },
});
