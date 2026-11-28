# Phase 2: comparing the variants

You discarded Variant B, so two directions remain. Both have a working Home page, an ISDC'27 / drone page and a Gallery, with real motion. In both, the Home hero leads with **Team COSMOS**, and ISDC'27 sits in a small "Next mission" card with a live countdown.

**How to view them:** run the `prototypes` server, which serves http://localhost:5173/. The page `/` links to every page. You can add these switches to any URL for testing: `?motion=reduce`, `?power=low`, `?webgl=off`.

| | **A: Mission Control** | **C: Orbital Minimal (with A's drone page)** |
|---|---|---|
| Look and feel | Dark and cinematic: a flight-control room with HUD panels, mono readouts, coordinates and Michroma display type | Light paper, navy hairlines, Sora/Inter/DM Mono. Calm and precise, like an observatory instrument or a technical drawing. Has a soft-navy dark theme |
| Home hero | WebGL Mars with a starfield and HUD; T-minus card in the corner | SVG orbits that draw themselves around the logo; an orange ISDC'27 marker travels one orbit; quiet countdown card |
| Drone page | 3D drone explodes on scroll (avionics stack revealed, 11 callouts that follow their parts), HUD mission schematics, telemetry Gantt | **The same structure as A** (at your request): a 3D drone rendered like a studio shot with blueprint edge lines, hairline mission schematics, Gantt chart |
| Gallery | "Survey Field": an infinite WebGL canvas you drag in any direction, with a minimap | "Orbital Carousel": a CSS 3D ring you drag, scroll or arrow-key around, plus an Index contact sheet |
| Motion intensity | High | Medium on Home and Gallery, high on the drone page |
| Performance (JS, gzip) | About 50 KB of libraries plus 7–13 KB of our own code per page. **Three.js (about 167 KB) loads lazily on Home, Drone and Gallery** | About 50 KB of libraries plus 3–8 KB of our own code. **Three.js only on the drone page.** Home and Gallery use no WebGL |
| Mobile | Static Mars until WebGL loads; numbered tags instead of 3D labels; grid gallery for reduced motion | Lightest first paint; drone shown as numbered tags plus a parts list; the ring shows 8 photos |
| Build effort (Phase 3) | Higher: three WebGL scenes to port and keep running | Medium: one WebGL scene, the rest SVG and CSS |
| Maintainability for students | Moderate: the HUD details need care when you add content | High: the simple grid and few one-off effects make adding content easy |
| Contrast risk | Low on dark (body text is cream on void) | Low; orange appears only in small accents |

## Screenshots
`docs/screenshots/`: each page at 1440 px and 390 px, for example `a-mission-control-index-1440.png` and `c-orbital-drone-390.png`.

## Recommendation
**Take C as the base, keep its drone page as it is now (A's structure), and consider A's "Survey Field" gallery as an optional upgrade.**

- **Why C:** it is light and fast and reads well to sponsors, judges and school visitors. It keeps the WebGL "wow" for the moment that matters most, the drone. It is also the easiest for the team to maintain once you've graduated.
- **When to choose A instead:** if you want the cinematic, space-agency feel everywhere. The cost is more JavaScript on every page and more work to build and maintain.
- **Mixes that work:**
  - C plus A's gallery;
  - C plus A's dark HUD styling inside the drone page only;
  - A's WebGL Mars as an option in the dark theme only.

## Notes for every option
Each variant has a token sheet, a list of motion moments and a performance note in its own `TOKENS.md`.

**Not yet verified:**
- Real touch swipe and pinch on a phone.
- Frame rate on low-end Android.
- Lighthouse scores. These come in Phase 3 on the real Next.js build.
