# COSMOS design system

The production site uses Variant C, "Orbital Minimal". It reads like an observatory instrument: lunar-cream paper, navy ink, 1 px hairlines, a strict 12-column grid, small DM Mono labels, and Mars orange used only as a signal.

**Where it lives**
- **Tokens:** CSS custom properties in `site/src/styles/base.css`, light theme first, with a soft-navy dark theme under `[data-theme="dark"]`.
- **Tailwind:** `site/src/styles/global.css` maps the tokens into Tailwind 4's `@theme`, so `bg-bg`, `text-ink`, `border-line`, `text-signal` and `font-mono` follow the active theme.
- **Motion tokens:** mirrored in JS as `DUR` and `EASE` in `site/src/scripts/runtime.ts`.

**Decisions the client made after the prototypes**
1. **The home hero leads with the brand.** "Student engineers, building robots for other worlds." ISDC'27 sits in a small "Next mission" card driven by the competition marked *Next mission* in `/admin`.
2. **The ISDC'27 page follows Variant A's structure:** a procedural Three.js drone that explodes on scroll, step-lit mission schematics, a telemetry Gantt and component and comms panels, all restyled in C.
3. **The gallery uses Variant A's "Survey Field":** a WebGL infinite canvas you can drag in any direction, restyled in C, with an accessible grid fallback.
4. **The blog is the "Mission Log":** a Turion-inspired news layout with build-week stamps and a scrubber for the 21-week build timeline.
5. **Light by default.** A technical drawing reads as dark ink on paper. The dark theme is a full theme, and the visitor's choice is remembered.

## Colour

### Primitives
| Token | Value | Note |
|---|---|---|
| `--navy-50…900` | `#F1F1F8 #DEDDEF #BDBBDF #9592C7 #6B68AB #4A4790 #353276 #23215A #1A1946 #121133` | 700 = brand space-navy |
| `--void` | `#08081A` | near-black, used for the dark-theme plate and the lightbox |
| `--mars-50…900` | `#FDF1EB #FADCCD #F5B79B #EF9169 #E3713F #D2572A #B5461F #923818 #6F2A12 #4C1D0C` | 500 = brand mars-orange |
| `--cream` / `--paper` / `--sky` | `#F6EBD9` / `#FBF7EF` / `#EEF0F8` | paper is a lighter lunar-cream |
| `--graphite` | `#5A5A66` | secondary ink |
| `--plate` | `#16152F` | the single dark "blueprint plate" |
| `--grad-mars-glow` | radial, `rgba(210,87,42,.28)` → 0 | reserved, used sparingly |
| `--grad-nebula` | `#23215A → #353276 → #6F2A12` | reserved |

### Semantic (light / dark)
| Token | Light | Dark |
|---|---|---|
| `--bg` | paper `#FBF7EF` | navy-900 `#121133` |
| `--bg-alt` | sky `#EEF0F8` | navy-800 `#1A1946` |
| `--surface` | `#FFFFFF` | `#1E1D4E` |
| `--ink` | navy-700 `#23215A` | cream `#F6EBD9` |
| `--ink-2` | graphite `#5A5A66` | `#B9B7D6` |
| `--line` / `--line-strong` | navy @ 20% / 45% | cream @ 18% / 42% |
| `--signal` (dots, marker, active) | mars-500 `#D2572A` | mars-400 `#E3713F` |
| `--signal-text` (small orange text) | mars-600 `#B5461F` | mars-300 `#EF9169` |
| `--btn-bg` / `--btn-ink` | navy / paper | cream / navy-900 |
| `--focus` | mars-600 | mars-300 |

### Contrast (WCAG 2.x)
| Pair | Ratio | Use |
|---|---|---|
| navy `#23215A` on paper `#FBF7EF` | 13.68 : 1 | body, headings |
| navy on sky `#EEF0F8` | 12.85 : 1 | alt sections |
| graphite `#5A5A66` on paper | 6.36 : 1 | secondary text, labels |
| graphite on sky | 5.97 : 1 | |
| mars-600 `#B5461F` on paper | 5.09 : 1 | small orange text (AA) |
| mars-600 on sky | 4.78 : 1 | |
| mars-500 `#D2572A` on paper | 3.83 : 1 | **non-text only** (dots, marker, arcs) |
| paper on navy (primary button) | 13.68 : 1 | |
| cream `#F6EBD9` on navy-900 `#121133` | 15.43 : 1 | dark body |
| `#B9B7D6` on navy-900 | 9.37 : 1 | dark secondary |
| mars-300 `#EF9169` on navy-900 | 7.74 : 1 | dark small orange text |
| cream on plate `#16152F` | 15.06 : 1 | plate corner and dimension text |
| `#C9C6E4` on plate | 10.72 : 1 | plate secondary |
| mars-500 on navy-700 | 3.58 : 1 | large/UI only, never body text |

## Type
Sora (display, 300–600), Inter (body), DM Mono (labels, numerals, captions, data; 300 for the thin countdown digits).

| Token | Value |
|---|---|
| `--fs-xs` | `clamp(.72rem, .70rem + .10vw, .78rem)`: mono labels, uppercase, +0.06em tracking |
| `--fs-sm` | `clamp(.875rem, .85rem + .10vw, .94rem)` |
| `--fs-base` | `clamp(1rem, .96rem + .20vw, 1.0625rem)`: body, line-height 1.6 |
| `--fs-lg` | `clamp(1.125rem, 1.05rem + .35vw, 1.3rem)`: ledes |
| `--fs-xl` | `clamp(1.5rem, 1.2rem + 1.2vw, 2.1rem)`: h3, statement |
| `--fs-2xl` | `clamp(2rem, 1.4rem + 2.6vw, 3.4rem)`: h2, Sora 300 |
| `--fs-3xl` | `clamp(2.6rem, 1.5rem + 4.8vw, 5.6rem)`: page h1 |
| hero h1 | `clamp(2.3rem, 1.3rem + 3vw, 4.1rem)`, Sora 300, −0.035em |
| `--fs-num` | `clamp(2rem, 1.3rem + 2.8vw, 3.6rem)`: stats readouts, DM Mono 300, tabular |

## Space, grid, radii, shadows
- Spacing (4 px base): `--s-1…10` = 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px. `--section: clamp(72px, 6vw + 40px, 160px)`.
- Grid: 12 columns, `--col-gap: clamp(16px, 2vw, 32px)`, `--gutter: clamp(16px, 4vw, 48px)`, max width 1320 px.
- Radii: `--r-0` 0 (default; everything is ruled), `--r-1` 2 px, `--r-2` 4 px, `--r-pill` 999 px (chips, pills, buttons).
- Shadows: `--sh-1` hairline, `--sh-2` soft card (gallery cards), `--sh-lift` deep, used only on the blueprint plate.
- Lines: every stroke is 1 px (`vector-effect: non-scaling-stroke` in SVG). Diagrams use 1.25 px, timeline arcs 5 px.

## Motion tokens
| Token | CSS | JS |
|---|---|---|
| micro (hover, press, chip) | `--dur-micro: 180ms` | `DUR.micro .18` |
| UI (theme, menu, step state) | `--dur-ui: 240ms` | `DUR.ui .24` |
| reveal (sections) | `--dur-reveal: 800ms` | `DUR.reveal .8` |
| draw (orbit intro) | `--dur-draw: 1400ms` | `DUR.draw 1.4` |
| ease out | `cubic-bezier(.22,1,.36,1)` | `EASE.out 'expo.out'`, `EASE.soft 'power3.out'` |
| ease in-out | `cubic-bezier(.65,0,.35,1)` | `EASE.inout 'power2.inOut'` |
| scrub | linear | `'none'`, ScrollTrigger `scrub: .5–.6` |


## Motion principles
- Every animation explains, guides or rewards. Motion with no purpose is a bug.
- **Durations:** micro interactions 180–240 ms, section reveals 800 ms, line draws 1.4 s. Scroll scenes are tied to scroll progress (`scrub`).
- **No scroll-jacking:** pins are at most 150 vh, and Lenis keeps native keyboard scrolling working.
- **`prefers-reduced-motion`:** fades only, with no Lenis, parallax, scrub, pin or WebGL animation. 3D scenes show static fallbacks.
- **WebGL** (ISDC'27 drone, gallery) is imported dynamically only on capable devices, with DPR capped at 1.75. It renders on demand and pauses when off-screen or when the tab is hidden.
- **Test switches** (append to any URL): `?motion=reduce`, `?power=low`, `?webgl=off`.
