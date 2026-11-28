# Team COSMOS website

Astro 6, TypeScript, Tailwind 4, GSAP, Lenis and Three.js. Content comes from Sanity, edited at `/admin`, and the site is hosted on Vercel.

## 1. Run it locally

You need Node.js 22.12 or later.

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # type-check + production build
```

Without Sanity credentials the site uses the seed content in `src/content/seed/`. That's fine for development.

## 2. Connect Sanity (one-time, about 10 minutes)

1. **Create the project.** Go to https://www.sanity.io/manage, sign in with the team Google account, and choose **Create project**. Name it "COSMOS", use the Free plan, and keep the dataset `production`.
2. **Add the environment variables.** Copy `.env.example` to `.env` and fill in:
   ```
   PUBLIC_SANITY_PROJECT_ID=<from sanity.io/manage>
   PUBLIC_SANITY_DATASET=production
   PUBLIC_SITE_URL=https://<your-domain>
   ```
3. **Allow the site to talk to Sanity.** Under **API → CORS origins**, add `http://localhost:4321` and your production URL, both with **Allow credentials** ticked. The Studio at `/admin` needs this to log in.
4. **Import the starter content** (posts, ISDC'27, gallery, team, events, sponsors):
   ```bash
   node --experimental-strip-types scripts/export-seed.ts   # writes seed.ndjson
   npx sanity login
   npx sanity dataset import seed.ndjson production --replace
   ```
5. **Invite the team.** In sanity.io/manage, go to **Members → Invite**. Only invited members can sign in to `/admin`, using Google, GitHub or email.
   - **Free plan:** Sanity offers only the **Administrator** and **Viewer** roles ([pricing](https://www.sanity.io/pricing)). Invite everyone who edits as Administrator. Put the real site admins' emails in `PUBLIC_SANITY_STUDIO_ADMINS`. Everyone else then sees a content-only Studio, without site settings, the inbox or the query tool. This is a **Studio UI restriction, not an API permission**, so only invite people you trust.
   - **Growth plan (about $15 per seat per month):** invite content people with the **Editor** role. Sanity's API then enforces content-only access server-side.
6. **Enable the contact form (optional).** Under **API → Tokens**, add a token with the **Editor** role, named "contact-form". Store it as `SANITY_API_WRITE_TOKEN` in Vercel. **Never commit it, and never prefix it with `PUBLIC_`.** Messages then appear in `/admin → Inbox`. Without the token, the form falls back to email.

## 3. Deploy on Vercel

1. **Import the repo.** In Vercel, choose **Add New → Project** and import `cosmos-nmit/cosmos-website`.
   - **Root Directory:** leave it empty (the repo root). The framework is detected as Astro.
   - **Environment variables:** the ones from step 2, plus `SANITY_API_WRITE_TOKEN` if you use the form.
2. **Add your domain.** Go to **Settings → Domains**, add the domain, and follow the DNS instructions. Then set `PUBLIC_SITE_URL` to it and redeploy.
3. **Auto-publish when content changes.**
   - In Vercel, under **Settings → Git → Deploy Hooks**, create a hook named "sanity" on `main`.
   - In Sanity, under **API → Webhooks → Create**:
     - URL: the deploy hook;
     - Dataset: production;
     - Trigger on: create, update, delete;
     - Filter: `!(_type in ["contactMessage"])`;
     - HTTP method: POST.

   Publishing in `/admin` then updates the live site in about a minute.
4. **Publish scheduled posts.** Add the same deploy hook as the GitHub secret `VERCEL_DEPLOY_HOOK`. The workflow `.github/workflows/nightly-rebuild.yml` rebuilds every night at 00:05 IST, so posts with a future publish date go live on their date.

## 4. Where things are

| Path | What |
|---|---|
| `src/pages/` | Routes: `/`, `/isdc-2027`, `/blog`, `/competitions`, `/gallery`, `/about`, `/team`, `/events`, `/sponsors`, `/join`, `/research`, `/rss.xml`, `/api/contact` |
| `src/lib/content.ts` | The only data API pages use: Sanity first, seed as fallback |
| `src/lib/sanity/queries.ts` | GROQ queries |
| `sanity/schemas/` | CMS schemas (what editors see in `/admin`) |
| `sanity.config.ts` | Studio setup: desk structure, roles, theme |
| `src/styles/base.css` | Design tokens and motion timings (CSS custom properties) |
| `src/scripts/runtime.ts` | Shared motion runtime (Lenis, reveals, theme, capability checks) |
| `src/content/seed/drone.ts` | Drone specs, missions and the 21-week timeline. Update `currentWeek` as the build advances |

**Test switches** (append to any URL): `?motion=reduce`, `?power=low`, `?webgl=off`.
