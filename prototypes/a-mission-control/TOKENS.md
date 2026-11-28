# Variant A · Mission Control: design tokens

Dark, cinematic flight-control room. The light theme is a "daylight console". All tokens live in `css/base.css` (`:root` and `:root[data-theme="light"]`). Motion constants are mirrored in `window.MC.MOTION` (`js/core.js`).

> **Client correction applied:** ISDC'27 is *not* the star of the Home page. The Home hero leads with **Team COSMOS**: the badge, the name (Michroma), and the original line "Student engineers building robots for other worlds." ISDC'27 is a compact secondary **"Next mission" HUD card** in the hero's top-right corner (bottom-flow on phones). It holds "Next mission · ISDC'27", a small T− countdown, the "In fabrication" tag and a "View mission" link to `drone.html`. ISDC stays prominent on `drone.html`, where the mandatory SPROS/ISDC block lives.

## Colour

### Brand scales
| Token | Hex | | Token | Hex |
|---|---|---|---|---|
| `--void` | `#07061A` | | `--mars-900` | `#4A1A0B` |
| `--navy-950` | `#0B0A24` | | `--mars-800` | `#6E2810` |
| `--navy-900` | `#0E0D2B` | | `--mars-700` | `#96361A` |
| `--navy-800` | `#15143D` | | `--mars-600` | `#A8401C` |
| `--navy-700` | `#1C1A4C` | | `--mars-550` | `#B84822` |
| `--navy-600` (base) | `#23215A` | | `--mars-500` (base) | `#D2572A` |
| `--navy-500` | `#34327A` | | `--mars-400` | `#E07548` |
| `--navy-400` | `#4C4A9A` | | `--mars-300` | `#EA9670` |
| `--navy-300` | `#7B79BF` | | `--mars-200` | `#F2B89A` |
| `--navy-200` | `#ABAAD9` | | `--mars-100` | `#F8D9C8` |
| `--navy-100` | `#D5D4EE` | | `--mars-50` | `#FCEEE6` |
| `--navy-50` | `#EEF0F8` | | `--cream` / `--cream-50` | `#F6EBD9` / `#FBF6EE` |
| `--graphite` | `#5A5A66` | | `--signal` (LINK OK) | `#7FD8A8` |

Gradients: `--grad-mars-glow` (radial orange to rust to transparent, used behind the ISDC and SPROS panels) and `--grad-nebula` (navy-400 plus a faint orange haze, used behind the hero and CTA).

### Semantic tokens
| Token | Dark (flight deck) | Light (daylight console) |
|---|---|---|
| `--bg` | `#07061A` void | `#EEF0F8` sky |
| `--surface` / `--surface-2` | `#0E0D2B` / `#15143D` | `#FBF6EE` / `#F6EBD9` cream |
| `--ink` | `#F6EBD9` | `#23215A` |
| `--ink-muted` | `#B9B2C8` | `#4A4870` |
| `--ink-dim` | `#9A95B5` | `#5A5A66` |
| `--accent` (UI, fills, large text) | `#D2572A` | `#A8401C` |
| `--accent-text` (small text) | `#EA9670` | `#96361A` |
| `--accent-ink` (text on accent) | `#07061A` | `#FFFFFF` |
| `--ok` | `#7FD8A8` | `#1E7A4E` |
| `--line` / `--line-strong` | cream 12% / 28% | navy 14% / 32% |

### Contrast (WCAG 2.2, computed)
| Pair | Ratio | Use |
|---|---|---|
| cream `#F6EBD9` on void `#07061A` | 16.96 | body text, dark |
| cream on navy-800 `#15143D` | 14.84 | text on panels |
| ink-muted `#B9B2C8` on void | 9.78 | secondary text |
| ink-dim `#9A95B5` on navy-900 | 6.61 | labels, mono meta |
| mars-300 `#EA9670` on void | 8.66 | small accent text, dark |
| mars-500 `#D2572A` on void | 4.89 | accent UI and large text |
| void on mars-500 (primary button) | 4.89 | button label, dark |
| mars-500 on navy-600 | 3.58 | large text / UI only (never body) |
| navy `#23215A` on sky `#EEF0F8` | 12.85 | body text, light |
| `#4A4870` on sky | 7.53 | secondary text, light |
| mars-700 `#96361A` on sky | 6.50 | small accent text, light |
| white on mars-600 `#A8401C` (primary button) | 6.15 | button label, light |
| signal `#7FD8A8` on void / `#1E7A4E` on sky | 11.70 / 4.67 | LINK OK tags |

The CAD-render panels and the 3D scene keep a fixed dark backdrop with fixed cream and mars-300 text, so their contrast is the same in both themes.

## Type
- **Display:** Michroma (wide, technical; it echoes the wordmark). Used only for the hero name, h2s, big numbers and wordmarks.
- **Body:** IBM Plex Sans 400/500/600.
- **Readouts:** IBM Plex Mono 400/500 for HUD labels, countdown digits, specs, nav and buttons, with `tabular-nums`.

| Token | Value |
|---|---|
| `--step--2` | `clamp(.69rem, .67rem + .08vw, .75rem)` |
| `--step--1` | `clamp(.8rem, .78rem + .1vw, .875rem)` |
| `--step-0` | `clamp(1rem, .96rem + .2vw, 1.125rem)` |
| `--step-1` | `clamp(1.15rem, 1.06rem + .45vw, 1.4rem)` |
| `--step-2` | `clamp(1.3rem, 1.12rem + .85vw, 1.85rem)` |
| `--step-3` | `clamp(1.5rem, 1.2rem + 1.5vw, 2.5rem)` |
| `--step-4` | `clamp(1.75rem, 1.2rem + 2.6vw, 3.4rem)` |
| `--step-hero` | `clamp(1.6rem, .9rem + 3.6vw, 4.6rem)` (kept modest because Michroma is very wide) |

Mono labels use 0.12–0.18em tracking and uppercase. Section labels read as a mission log: `LOG 003 / CURRENT PROJECT`.

## Space, radii, shadows
- **Space (4 px base):** `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 24 · `--s-6` 32 · `--s-7` 48 · `--s-8` 64 · `--s-9` 96 · `--s-10` 128. `--section: clamp(72px, 10vw, 152px)`, `--gutter: clamp(16px, 4vw, 48px)`, `--maxw: 1320px`.
- **Radii (technical, near-square):** `--r-1` 2px · `--r-2` 4px · `--r-3` 8px · `--r-pill` (filter chips only).
- **Shadows:** `--shadow-1` (inset hairline plus a soft drop), `--shadow-2` (lifted card or lightbox), `--glow` (1px Mars ring plus a 24px orange bloom on primary-button hover).
- **HUD frame:** `.hud-frame` draws crosshair corner brackets with eight background gradients (`--hb` colour, `--hs` 14px length, `--hw` 1px weight), so it needs no extra markup.

## Motion tokens
| Token | CSS | JS (`MC.MOTION`) | Use |
|---|---|---|---|
| micro | `--dur-micro: 180ms` | `dur.micro .18` | hovers, toggles, tooltips |
| short | `--dur-short: 240ms` | `dur.short .24` | theme fade, chip and filter fades |
| med | `--dur-med: 450ms` | `dur.med .45` | lightbox FLIP, card lift |
| reveal | `--dur-reveal: 800ms` | `dur.reveal .8` | section reveals, schematic steps |
| ease-out | `cubic-bezier(.22,1,.36,1)` | `ease.out 'expo.out'` | reveals, entrances |
| ease-in-out | `cubic-bezier(.65,0,.35,1)` | `ease.inOut 'power3.inOut'` | state changes, FLIP back |
| snap | `cubic-bezier(.3,1.4,.5,1)` | `ease.snap 'back.out(1.6)'` | small toggles |

## Rationale
Mission Control is for the people who judge or fund engineering: ISDC judges, technical sponsors such as SolidWorks, Altium and Ansys, and engineering students who want to join a serious crew. It speaks their language: telemetry readouts, real units, numbered logs and a real 3D airframe they can take apart. Warm Mars orange on a void-navy base keeps it cinematic rather than neon sci-fi. Following the client correction, the home page introduces the *team* first and treats ISDC'27 as the current mission card. **Trade-offs:** it has the heaviest JavaScript of the three variants, because Three.js (≈167 KB gzip) is lazy-loaded for the hero, the drone and the gallery. The dark-first look can feel cold for outreach audiences such as schools; the daylight console softens that. Michroma is beautiful but very wide, so it is limited to headings and numbers, and body copy stays in Plex Sans.

## Motion moments
| What | Trigger | Duration / easing | Why |
|---|---|---|---|
| Hero copy and mission card stagger in | page load (CSS, no gate) | 800ms ease-out, 60ms stagger; card at +420ms | Guides reading order: badge, name, line, CTA, then the next-mission card |
| Mars rotation and twinkling starfield | WebGL lazy-loaded at idle | continuous, 0.035 rad/s | Sets the world; the CSS Mars sits underneath, so the hand-off is seamless |
| Pointer parallax on stars | pointer move over hero | lerp 0.04 per frame | Rewards exploration with depth |
| T− countdown digits | every 1s (screen-reader text once per minute) | instant | The live mission clock; `role="timer"` keeps it quiet for screen readers |
| Section reveals (`[data-reveal]`) | IntersectionObserver, 8% in view | 800ms ease-out, translateY 24px | Paces long pages; under reduced motion it is a fade only |
| Stat count-ups | 40% in view | 1.4s power2.out | Makes real numbers (17, 1.8 kg, 21, 550+) feel measured |
| Drone orbit, then explode, then identify | **scroll-scrubbed**, pinned for 150 vh | tied to scroll (Lenis-smoothed) | Explains how the airframe goes together: lid up, props up, arms out, pods down, avionics stack revealed |
| HUD callouts track 3D parts | each rendered frame | staggered fade over 8% of progress each | Names every part where it physically sits |
| SEQ 01/02/03 readout and progress bar | scroll progress | instant | Shows where you are in the pinned scene and that it ends |
| Mission schematic steps light up | each step crosses the viewport centre | 800ms ease-out; path draw 900ms; altitude bars 800ms with 120ms stagger | Explains each mission one step at a time; scrolling back up rewinds it |
| Flight-path dash flow, downwash arrows, dust blow-off, survey sweep | active step only | 0.9–8s linear loops | Shows motion that a still diagram can't (airflow, path direction) |
| Gantt bars grow, fill to NOW, NOW tag blinks | 30% in view | bars 700ms with 50ms stagger; fill 1.4s in-out; blink 1.4s steps | Shows "where we are in 21 weeks" at a glance |
| Survey Field pan with inertia, bend and scale | drag, wheel/trackpad, arrow keys | lerp 0.14 per frame; fling decays 0.93 per frame; bulge scales with speed | Turns the archive into a field site to survey; the bend gives a physical response |
| Album filter fades other tiles out | chip press | alpha lerp ≈ 400ms; camera glides to the nearest match | Keeps context while focusing on one album |
| Shared-element lightbox (FLIP) | open/close from a plane or a thumbnail | 480ms ease-out in; 380ms in-out back | Keeps you oriented between the grid and the full view |
| Lightbox prev/next slide | buttons, ←/→, swipe | 160ms out, 220ms in | Shows direction of travel |
| Button, chip and nav hover | hover/focus | 180ms ease-out | Feedback |

**Reduced motion** (`prefers-reduced-motion: reduce`, or `?motion=reduce` for testing): no Lenis, no WebGL (CSS Mars plus static stars, the CAD render with hotspot buttons, and the DOM grid), no pinning or scrubbing, no loops, and fades only.

## Performance
| Page | Own JS (gzip) | Vendor JS (gzip) | WebGL | Notable assets |
|---|---|---|---|---|
| Home | core 2.6 + home 1.5 + mars 3.3 ≈ **7 KB** | GSAP 28 + ScrollTrigger 18 + Lenis 4 ≈ 50 KB; Three 167 KB lazy, at idle, rich devices only | Yes (hero, lazy) | logo 20 KB, CAD 41 KB webp (lazy) |
| Drone | core 2.6 + drone 3.3 + drone3d 6.5 ≈ **12 KB** | 50 KB + Three 167 KB, loaded 800 px before the scene | Yes (procedural model, renders on demand only) | CAD 16–41 KB for the fallback; 7 component JPGs ≈ 290 KB (lazy) |
| Gallery | core 2.6 + gallery 5.2 + field 4.8 ≈ **13 KB** | 50 KB + Three 167 KB (only in Field mode) | Yes (Survey Field) | manifest 47 KB (LQIPs inline); 800px thumbnails ≈ 40 KB each, loaded as tiles near the viewport |

- **The hero is never gated:** all text is HTML and paints at once, and WebGL fades in over an identical CSS Mars.
- **DPR is capped** at 1.75 (1 on low power). `powerPreference: 'low-power'` for the hero.
- **Rendering pauses** off-screen (IntersectionObserver) and when the tab is hidden. The drone renders only when scroll progress changes. The field loop sleeps when nothing is moving.
- **Low power** (Save-Data, ≤ 2 GB of device memory or ≤ 2 cores; force it with `?power=low`) or WebGL failure (`?webgl=off`) gets the static fallbacks.
- **Mobile:** the same lazy strategy applies. The drone scene switches to numbered tags plus a two-column parts index. The field uses smaller tiles, and the minimap and HUD shrink.
