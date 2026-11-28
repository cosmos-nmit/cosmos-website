// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import sanity from '@sanity/astro';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const projectId = env.PUBLIC_SANITY_PROJECT_ID;
const dataset = env.PUBLIC_SANITY_DATASET || 'production';
const site = env.PUBLIC_SITE_URL || 'https://cosmos-nmit.vercel.app';

export default defineConfig({
  site,
  output: 'static',
  adapter: vercel({ imageService: true }),
  trailingSlash: 'ignore',
  integrations: [
    // Sanity is optional at build time: without a project ID the site builds from the local seed content in src/content/seed.
    ...(projectId
      ? [sanity({ projectId, dataset, useCdn: true, apiVersion: '2026-11-01', studioBasePath: '/admin' })]
      : []),
    react(),
    sitemap({ filter: (page) => !page.includes('/admin') }),
  ],
  vite: { plugins: [tailwindcss()] },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
