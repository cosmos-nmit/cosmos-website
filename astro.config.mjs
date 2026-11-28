// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import sanity from '@sanity/astro';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

// .env files locally; on Vercel the variables come from process.env (Project → Settings → Environment Variables).
const env = { ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''), ...process.env };
// Accept the names Sanity's Vercel integration creates (NEXT_PUBLIC_*, SANITY_STUDIO_*, SANITY_API_*) as well as ours.
// Values pasted into dashboards often carry spaces or quotes; Sanity rejects a project ID with either.
/** @param {unknown} v */
const clean = (v) => (v == null ? '' : String(v).trim().replace(/^['"]|['"]$/g, '').trim());
/** @param {...string} keys */
const pick = (...keys) => keys.map((k) => clean(env[k])).find(Boolean);
const projectId = pick('PUBLIC_SANITY_PROJECT_ID', 'SANITY_STUDIO_PROJECT_ID', 'NEXT_PUBLIC_SANITY_PROJECT_ID', 'SANITY_API_PROJECT_ID');
const dataset = pick('PUBLIC_SANITY_DATASET', 'SANITY_STUDIO_DATASET', 'NEXT_PUBLIC_SANITY_DATASET', 'SANITY_API_DATASET') || 'production';
const site = env.PUBLIC_SITE_URL || 'https://cosmosnmit.vercel.app';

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
  vite: {
    plugins: [tailwindcss()],
    // Expose the resolved (non-secret) project ID and dataset under one name to all site, Studio and API code.
    define: {
      'import.meta.env.PUBLIC_SANITY_PROJECT_ID': JSON.stringify(projectId ?? ''),
      'import.meta.env.PUBLIC_SANITY_DATASET': JSON.stringify(dataset),
    },
    // Dev only: pre-bundle the Studio's dependencies at startup. Otherwise Vite discovers them while
    // /admin loads, re-optimizes and invalidates chunks the open page is still requesting
    // ("Failed to fetch dynamically imported module").
    optimizeDeps: {
      include: [
        'react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react-is', 'styled-components',
        'sanity', 'sanity/structure', 'sanity/router', '@sanity/vision',
        'gsap', 'gsap/ScrollTrigger', 'gsap/MotionPathPlugin', 'lenis', 'three',
      ],
      holdUntilCrawlEnd: true,
    },
  },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
