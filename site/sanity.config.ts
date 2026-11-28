/* Sanity Studio config. Served inside the site at /admin by @sanity/astro.
   Users and roles (Administrator, Editor) are managed at sanity.io/manage and enforced by Sanity's API. */
import { defineConfig, buildLegacyTheme } from 'sanity';
import { structureTool, type StructureResolver } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes, SINGLETONS, ADMIN_ONLY } from './sanity/schemas';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID as string;
const dataset = (import.meta.env.PUBLIC_SANITY_DATASET as string) || 'production';

const theme = buildLegacyTheme({
  '--black': '#121133',
  '--white': '#FBF7EF',
  '--gray-base': '#5A5A66',
  '--component-bg': '#FBF7EF',
  '--component-text-color': '#23215A',
  '--brand-primary': '#23215A',
  '--default-button-color': '#5A5A66',
  '--default-button-primary-color': '#23215A',
  '--default-button-success-color': '#2E7D4F',
  '--default-button-warning-color': '#B5461F',
  '--default-button-danger-color': '#B3261E',
  '--state-info-color': '#23215A',
  '--state-success-color': '#2E7D4F',
  '--state-warning-color': '#B5461F',
  '--state-danger-color': '#B3261E',
  '--main-navigation-color': '#23215A',
  '--main-navigation-color--inverted': '#FBF7EF',
  '--focus-color': '#D2572A',
});

/* Who counts as a site admin in the Studio.
   - Sanity Growth plan: real "editor" members are never admins (enforced by Sanity's API).
   - Sanity Free plan: only Administrator/Viewer roles exist, so everyone who edits is an Administrator.
     List the site admins' emails in PUBLIC_SANITY_STUDIO_ADMINS (comma-separated); everyone else gets
     the content-only Studio. On Free this is a UI restriction, not an API-level permission. */
const ADMIN_EMAILS = String(import.meta.env.PUBLIC_SANITY_STUDIO_ADMINS ?? '')
  .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
type StudioUser = { email?: string; roles?: { name: string }[] } | null | undefined;
const isAdmin = (user: StudioUser) => {
  const roleAdmin = (user?.roles ?? []).some((r) => r.name === 'administrator');
  if (!roleAdmin) return false;
  return ADMIN_EMAILS.length === 0 || ADMIN_EMAILS.includes(String(user?.email ?? '').toLowerCase());
};

const structure: StructureResolver = (S, ctx) => {
  const admin = isAdmin(ctx.currentUser);
  const singleton = (type: string, title: string) =>
    S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type).title(title));
  return S.list()
    .title('COSMOS')
    .items([
      singleton('homePage', 'Home page'),
      S.divider(),
      S.documentTypeListItem('post').title('Mission Log'),
      S.documentTypeListItem('competition').title('Competitions'),
      S.documentTypeListItem('album').title('Gallery albums'),
      S.divider(),
      S.documentTypeListItem('event').title('Events'),
      singleton('teamPage', 'Team'),
      S.documentTypeListItem('sponsor').title('Sponsors'),
      S.documentTypeListItem('pressMention').title('Press mentions'),
      S.documentTypeListItem('author').title('Authors'),
      ...(admin
        ? [S.divider(), S.documentTypeListItem('contactMessage').title('Inbox'), singleton('siteSettings', 'Site settings & navigation')]
        : []),
    ]);
};

export default defineConfig({
  name: 'cosmos',
  title: 'COSMOS Admin',
  projectId,
  dataset,
  basePath: '/admin',
  theme,
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: '2026-11-01' })],
  schema: {
    types: schemaTypes,
    // Singletons can't be created from "New document"
    templates: (templates) => templates.filter(({ schemaType }) => !SINGLETONS.includes(schemaType) && schemaType !== 'contactMessage'),
  },
  document: {
    // Singletons can't be duplicated or deleted; Editors can't act on admin-only types.
    actions: (prev, ctx) => {
      if (SINGLETONS.includes(ctx.schemaType)) return prev.filter(({ action }) => action && ['publish', 'discardChanges', 'restore'].includes(action));
      if (ADMIN_ONLY.includes(ctx.schemaType) && !isAdmin(ctx.currentUser)) return [];
      return prev;
    },
  },
  tools: (prev, ctx) => (isAdmin(ctx.currentUser) ? prev : prev.filter((t) => t.name !== 'vision')),
});
