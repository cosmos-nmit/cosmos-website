# Phase 2 prototype brief (shared by all three variants)

You are a senior creative developer building ONE clickable, award-level prototype direction for **Team COSMOS** (the NMIT Space Robotics Society, Bengaluru). The team is building a quadcopter for the **SPROS International Space Drone Challenge (ISDC) 2027**, with finals on 1–2 Feb 2027. The headline message is **"Next mission: ISDC'27"**. Read `docs/research.md` for the motion research.

## Where things are
- Static server: `http://localhost:5173/`, which serves `C:\Users\DELL\Documents\COSMOS\prototypes\`. It is already running; don't start another.
- Write files **only inside your own variant folder**. Do not edit `prototypes/shared/` or the other variants.
- Shared data (plain scripts, load with `<script src>`):
  - `../shared/content.js`: `window.COSMOS`, holding all copy, specs, missions, the 21-week timeline, team, events and sponsors. **Use only these facts. Don't invent awards, results, numbers or quotes.** The drone has no name yet ("Drone name TBC").
  - `../shared/assets/gallery/manifest.js`: `window.COSMOS_GALLERY = {albums:[{slug,title}], items:[{id,album,src,src800,w,h,type:'photo'|'video',caption,credit,lqip}]}`. Image paths are relative to `../shared/assets/gallery/`. There are 38 items in 5 albums. `lqip` is a tiny blurred data URI for blur-up loading. Video items have no real video yet, so show the poster with a play badge and say "video placeholder" in the lightbox.
- Shared assets in `../shared/assets/`:
  - `cosmos-logo.webp` / `.png` (387×373, round badge, transparent corners);
  - `drone-cad.webp` (1492×1040; the CAD render of the drone on a dark #1b1b1b–#2a2a2a background) and `drone-cad-800.webp`;
  - `components/*.jpg` (600×600 manufacturer shots on white: tx16s, dbr4, rp1, pixhawk, telemetry, o4pro, mt2213).
- Vendored libraries in `../shared/vendor/`:
  - plain UMD globals: `gsap.min.js`, `ScrollTrigger.min.js`, `Flip.min.js`, `Observer.min.js`, `Draggable.min.js`, `MotionPathPlugin.min.js`; `lenis.min.js` (global `Lenis`);
  - ES module: `three.module.min.js` (r160). Use `import * as THREE from '../shared/vendor/three.module.min.js'`.
- Fonts: Google Fonts `<link>` tags are fine.

## Pages to build (in your folder)
1. **`index.html`, the full Home page:**
   - **Header:**
     - logo plus nav (Home, About, Team, ISDC'27 → `drone.html`, Competitions, Events, Blog, Gallery → `gallery.html`, Sponsors, Join);
     - pages that aren't in the prototype link to `#` with `aria-disabled` and a "Phase 3" tooltip;
     - a theme toggle;
     - a mobile menu.
   - **Hero (client correction: ISDC'27 must NOT be the star of the show):**
     - the hero is about **Team COSMOS itself**: the logo, the name, and a strong brand line about who they are (an NMIT student team that designs, builds and flies space-robotics systems). Write an original line in that spirit, e.g. "Student engineers building robots for other worlds." Keep it short and grounded;
     - **ISDC'27 is a secondary element**: a compact "Next mission" card, chip or ticker in a corner of the hero or just below it. It shows "Next mission · ISDC'27", a small live countdown to `COSMOS.nextMission.finals`, the status "In fabrication", and a "View mission" link to `drone.html`. It stays visible above the fold on desktop, but it must not compete with the brand headline;
     - the primary CTA can be "Explore our work", "Join" or similar.
   - **Mission statement:** who COSMOS is.
   - **Highlights:** the current project (the drone, with the CAD render), animated stats, and the 2026 events plus upcoming events.
   - **A short SPROS / ISDC 2027 teaser:** it links to https://roverchallenge.org/isdc and shows the hashtags #SpaceRoboticsSociety #ISDC2027 #SprosWeek.
   - **Sponsor strip:** SolidWorks, Altium and Ansys as styled text wordmarks (no real logos), plus a "Your logo here?" tile that links to sponsoring.
   - **Join / sponsor CTA.**
   - **Footer:** Instagram, LinkedIn, email `cosmos.rai@nmit.ac.in`, the IEEE paper link, NMIT credit, and the hashtags.
2. **`drone.html`, the ISDC 2027 / Our Drone scroll showpiece:**
   - a short hero;
   - the **build breakdown**: the airframe, carbon-fibre arms, 3D-printed fuselage, motors, flight controller, radio links and payload bay. Use `COSMOS.drone.callouts`; the x/y fractions line up with parts on `drone-cad.webp`;
   - a spec readout;
   - the **two missions** explained with **animated diagrams**;
   - the **21-week timeline**: done / active / critical / float / milestone, from `COSMOS.timeline`. Activities 1–4 are done and 6 (fabrication) is active; the current week is about week 11–12;
   - the components and comms links;
   - **the mandatory SPROS/ISDC info block**: what SPROS and ISDC are, the link to https://roverchallenge.org/isdc, and the three hashtags. It must be clearly visible because judges check it;
   - a CTA.
3. **`gallery.html`, the Gallery showpiece:**
   - album filter chips plus an "All" view;
   - your variant's **immersive concept** (below);
   - a **shared-element (FLIP) transition** from the thumbnail into a fullscreen lightbox, which:
     - supports prev/next, swipe on touch, the keyboard (←/→/Esc) and zoom (click or pinch / double-tap to 2×);
     - shows the caption and credit;
     - traps focus and returns focus on close;
   - blur-up loading via `lqip`;
   - lazy loading, and `src800` for thumbnails;
   - **a calm plain grid when `prefers-reduced-motion: reduce`** is set (and a visible "Grid view" toggle for everyone).

## Non-negotiables
- **Motion:**
  - every animation must explain, guide or reward the visitor;
  - micro interactions take 150–250 ms and section reveals 600–900 ms; scroll scenes are tied to scroll progress;
  - define easing and duration tokens as CSS variables and JS constants.
- **Lenis + ScrollTrigger sync:**
  ```js
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  ```
  Don't use Lenis under reduced motion. Native keyboard scrolling (Space, PgDn, arrows) must still work.
- **No scroll-jacking:** pinned sections stay short (≤ about 150 vh of pin) and can always be scrolled past. Use no forced snapping.
- **`prefers-reduced-motion: reduce`:** fades only, with no parallax, scrubbing or WebGL animation (show a static frame).
- **Accessibility:** WCAG 2.2 AA contrast for every text/background pair, a skip link, visible `:focus-visible`, semantic headings (one h1 per page), alt text, `aria-live="polite"` off for the per-second countdown (announce at most per minute or not at all), and real buttons and links.
- **Theme:** a dark/light toggle that remembers the choice in `localStorage`, with every access wrapped in try/catch. Set the theme before first paint to avoid a flash.
- **Responsive:** 360 → 2560 px with no horizontal page scroll. Check 390 and 1440.
- **Performance:**
  - lazy-load heavy things;
  - WebGL only where your variant needs it, with `devicePixelRatio` capped at 1.5–2 and a static fallback image on low-power devices or failure;
  - pause rendering when off-screen or when the tab is hidden.
- **Brand base colours (from the logo):**
  - space-navy `#23215A`;
  - mars-orange `#D2572A`;
  - lunar-cream `#F6EBD9`;
  - sky-tint `#EEF0F8`;
  - graphite `#5A5A66`.

  Extend these into your variant's system: 50–900 tints and shades, a void near-black, a Mars-glow gradient, a nebula gradient, and semantic tokens. Note that `#D2572A` on navy is about 3.3:1, so it is fine for large text and UI but not for body text. Use a lighter orange tint for small text on dark backgrounds.
- **Original work only:** don't copy any reference site's layout, art or copy.
- **Code:** plain HTML, CSS and JS, no build step. Keep JS organised (one `main.js` plus page modules is fine). Don't include console errors.

## Deliverable: `TOKENS.md` in your folder
- the design-token sheet: colours (with contrast ratios for key pairs), type scale (fluid `clamp()`), spacing, radii, shadows, and motion durations and easings;
- a one-paragraph rationale: who it appeals to, and the trade-offs;
- a table of **motion moments**: what animates, the trigger, the duration and easing, and why;
- a performance note: the estimated JS and asset weight per page, whether it uses WebGL, and the mobile strategy.

## Verify before you finish
- Open your own tab with `mcp__Claude_Browser__tabs_create` (other agents share this browser, so never close or navigate tabs you didn't create), then `navigate` to your pages.
- Check `read_console_messages` for errors on all three pages.
- Take screenshots at desktop and at 390 px with `resize_window` on your tab. Reset to the `desktop` preset when done.
- Try reduced motion if you can (e.g. temporarily force your reduced-motion code path) and the lightbox keyboard flow.
- Close your tab at the end.
- **Report back** (under 300 words): the files created, what works, known issues or shortcuts, and the estimated JS weight.
