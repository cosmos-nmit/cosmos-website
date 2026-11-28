# Phase 3 build brief (shared by the page agents)

You are a senior creative developer building part of the production **Team COSMOS** website. Team COSMOS is the NMIT Space Robotics Society in Bengaluru, a student team building a Mars-analogue quadcopter for the SPROS International Space Drone Challenge (ISDC) 2027.

The client chose prototype **Variant C, "Orbital Minimal"** (`prototypes/c-orbital/`): light paper, navy hairlines, Sora / Inter / DM Mono, and Mars orange used only as a signal. Its drone page already uses Variant A's 3D exploded-view structure. The **gallery must use Variant A's "Survey Field"** (`prototypes/a-mission-control/gallery.html`, `js/gallery.js`, `js/field.js`), restyled in C's language.

## Project: `C:\Users\DELL\Documents\COSMOS\site\`
- **Stack:** Astro 6, TypeScript strict, Tailwind 4 (`@theme` mapped to our CSS tokens), GSAP + ScrollTrigger, Lenis and Three r160, all from npm. **Do not add React** to public pages; React exists only for the Sanity Studio.
- **Design system (read first, don't edit):**
  - `src/styles/base.css`: tokens, base styles, header, footer, `.wrap`, `.grid12`, `.section`, `.label`, `.btn`, `.pill`, `.tlink`, `.h2`, `.lede`, `[data-reveal]`;
  - `src/styles/global.css`: Tailwind plus the `.prose-cosmos` rich-text styles.
- **Layout (don't edit):** `src/layouts/BaseLayout.astro` takes the props `title`, `description`, `image`, `type`, `jsonLd` and `publishedTime`. It already renders the header (nav routes: `/`, `/about`, `/team`, `/isdc-2027`, `/competitions`, `/events`, `/blog` ("Mission Log"), `/gallery`, `/sponsors`, `/join`), the footer (which also links `/research` and `/rss.xml`), the skip link, the theme pre-paint, and the shared runtime.
- **Runtime (don't edit):** `src/scripts/runtime.ts`. In a page `<script>`, use `import { ORB, gsap, ScrollTrigger, DUR, EASE } from '@/scripts/runtime';`. It exposes:
  - `ORB.rm` (reduced motion), `ORB.canRich()`, `ORB.dprCap()`, `ORB.visibilityGate(el, cb)`, `ORB.reveal(scope)`, `ORB.count(el)` and `ORB.lenis`;
  - the window event `orb:theme`, fired when the theme changes.

  `[data-reveal]` and `[data-count]` elements animate automatically. Test switches: `?motion=reduce`, `?power=low`, `?webgl=off`.
- **Content (don't edit; read the types):**
  - `src/lib/types.ts` defines the types;
  - `src/lib/content.ts` provides `getSettings`, `getCompetitions`, `getCompetition(slug)`, `getNextMission`, `getPosts`, `getPost(slug)`, `getPress`, `getAlbums`, `getGalleryItems`, `getTeam`, `getEvents`, `getSponsors`, and `imgUrl(img, width)` / `imgSrcset(img)` for responsive images;
  - `src/lib/portableText.ts` provides `renderPortableText(body)`, `toc(body)`, `slugify` and `readingMinutes`;
  - static drone data lives in `src/content/seed/drone.ts`.

  Everything comes from Sanity when it's configured and from the seed otherwise. **Use only these facts. Don't invent awards, results, quotes or numbers.**
- **Media:** `/media/brand/` (`cosmos-logo-256.png`, `cosmos-logo.webp`, `drone-cad.webp`, `drone-cad-800.webp`, `drone-cad.jpg`), `/media/components/*.jpg`, and `/media/gallery/*.jpg` (placeholders).
- The site is a static build (`output: 'static'`). Use `getStaticPaths` for dynamic routes. A server endpoint can opt out with `export const prerender = false` (the Vercel adapter is installed).

## Rules
1. **Ownership:**
   - Only create or edit the files your task lists. Put page-specific CSS in the page's or component's `<style>` (or `src/styles/<area>.css`, imported by your pages) and page JS in `src/scripts/<area>/*.ts`.
   - If you need a change to a shared file, don't make it. Say so in your report.
   - You may copy and adapt prototype code; convert it to TypeScript modules that import from `@/scripts/runtime`, `three` and so on, with no globals like `window.COSMOS`. Render data server-side in Astro and pass it to scripts through `data-*` attributes or `<script type="application/json">`.
2. **Motion rules:**
   - Every animation must explain, guide or reward.
   - Micro interactions take 150–250 ms and reveals 600–900 ms; scroll scenes are tied to scroll progress.
   - There is no scroll-jacking, and pinned sections stay at or under about 150 vh.
   - Reduced motion gets fades only, with a static frame and no WebGL animation.
   - WebGL is lazy-loaded (dynamic `import('three')` only when needed), DPR is capped with `ORB.dprCap()`, rendering pauses when off-screen or when the tab is hidden, and there is a static fallback.
3. **Accessibility:** WCAG 2.2 AA contrast in **both** themes, one `h1` per page, semantic landmarks and headings, alt text, a visible `:focus-visible`, a full keyboard path, focus trap and return for dialogs, and no per-second `aria-live`.
4. **Performance (the target is Lighthouse mobile ≥ 90):**
   - the hero's text is HTML and paints at once;
   - images carry `width`/`height`, `loading="lazy"` (except the LCP image, which gets `fetchpriority="high"`), and `srcset` through `imgSrcset`;
   - no layout shift.
5. **Responsive:** 360 → 2560 px with no horizontal scroll. Check 390 and 1440.
6. **Verify:**
   - Run your **own** dev server in the background on your assigned port: `cd site && npx astro dev --port <PORT>`, run with `run_in_background`. Other agents use other ports.
   - Don't run `astro build`, since builds in parallel would collide; the lead runs the build. **Do** run `npx astro check` (expect only issues from your own files) and fix every error in your files.
   - Use the browser: open **your own tab** with `mcp__Claude_Browser__tabs_create`. Never close or navigate other tabs. Check `read_console_messages`, screenshot at 1440 and 390 (`resize_window` on your tab, then reset to `desktop`), and try the fallbacks with the query switches. Close your tab and stop your dev server when done.
7. **Report back** (under 300 words): the files you created, what works, anything you could not do, and any shared-file changes you need.
