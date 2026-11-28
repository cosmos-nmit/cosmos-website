# Variant C · Orbital Minimal: design tokens

An observatory instrument rendered as a website: lunar-cream paper, navy ink, 1 px hairlines, a strict 12-column grid, small DM Mono labels, and Mars orange used only as a tiny signal. Home and Gallery use no WebGL (SVG line art, CSS 3D and the shared photos). The drone page uses one lazy-loaded Three.js scene; see departure 3.

All tokens live as CSS custom properties at the top of `css/orbital.css`. Motion tokens are mirrored as JS constants (`ORB.DUR`, `ORB.EASE`) in `js/main.js`.

## Three deliberate departures from the site-wide brief

1. **Light theme by default.** The brief's direction is dark-first. This variant defaults to `data-theme="light"`, because a technical drawing reads as dark ink on pale paper. Hairlines, dimension lines and mono labels lose crispness when inverted, and a light page sets this variant clearly apart from A. The dark theme is still a full theme, a deep navy (`--navy-900 #121133`) rather than black, and the toggle remembers the choice (`localStorage` key `cosmos-c-theme`, set before first paint).
2. **The home hero leads with the brand, not ISDC'27** (client correction). The main line is a short brand statement: "Student engineers, building robots for other worlds." ISDC'27 is secondary in two places. First, the small orange satellite marker travelling the orbit. Second, a compact "Next mission · ISDC'27" card under the CTAs, with a small countdown, the "In fabrication" pill, the date and venue, and a "View mission →" link. The card sits above the fold at 1440 × 900, and its type is far smaller than the headline. On `drone.html` ISDC stays the subject, and the SPROS/ISDC block is mandatory.
3. **The drone page follows Variant A's structure, at the client's request.** `drone.html` was rebuilt on A's approach. It keeps A's section order and interaction patterns, all restyled in C's language:
   - **Build breakdown:** a pinned (150 vh) procedural Three.js quadcopter that orbits and explodes on scroll and reveals the avionics stack. Callouts track their parts. It is drawn as a studio render on paper: pale matte materials, navy `EdgesGeometry` hairlines, a soft navy ground shadow and a drafting ring. Leaders are 1 px with DM Mono labels, and the prop and tube carry dimension notes (10 × 4.5 in, Ø 12 / 10 mm). In the dark theme the materials turn navy and the lines cream.
   - **Missions:** step-lit schematics as hairline SVG.
   - **Timeline:** a telemetry Gantt with a NOW marker, replacing C's orbit timeline.
   - **Spec grid, component cards and comms table:** A's layouts, in C's styling.
   - **SPROS/ISDC:** a framed navy panel.

   The client allowed WebGL wherever it helps C. I kept it to the drone page. I chose not to add a WebGL layer to the Home hero, because the self-drawing SVG orbits are already the motif, and a particle field would dilute C's "lightest, most precise" identity.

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

## Rationale
Orbital Minimal is for the visitors who judge engineering by its precision: faculty, ISDC judges, sponsor engineers at SolidWorks/Altium/Ansys, and applicants who like CAD more than spectacle. It reads like a well-made instrument datasheet, so the team comes across as rigorous rather than flashy. It is also the lightest variant (about 9–25 KB of own JS per page, with WebGL only in the lazily loaded drone scene), which matters on campus Wi-Fi and phones. The trade-offs: it is quieter and less immediately "wow" than Mission Control; the light default departs from the dark brand mood; and most of the drama comes from line-drawing and choreography, with 3D reserved for the build breakdown. The placeholder gallery photos are dark, so they sit as dense blocks on the pale paper until real photography arrives.

## Motion moments
| What animates | Trigger | Duration / easing | Why |
|---|---|---|---|
| Hero orbits draw themselves (stroke-dashoffset), labels and logo fade in | page load | 1.4 s each, 0.1 s stagger, expo.out | introduces the orbit motif and the "instrument" mood without a loader |
| Orange ISDC'27 satellite travels the tilted orbit (MotionPathPlugin) | after intro, loops; paused off-screen | 28 s per orbit, linear | the next mission as a small moving signal, secondary to the brand line |
| Orbit groups rotate (6° / −10° / 14°) and the figure drifts | hero scroll-out, scrub .6 | tied to scroll | gentle depth; restrained parallax |
| Countdown digits | every second (visual only, `aria-hidden`; screen readers get a static sentence) | instant | live briefing feel without live-region noise |
| Section reveal (rise 16 px + fade) | enters at 88% of the viewport | 800 ms, power3.out, 80 ms stagger | sets reading rhythm |
| Stats count up | enters at 90% | 1.2 s, power2.out | makes real numbers tangible |
| Button dot nudges | hover | 240 ms | affordance |
| Drone (3D): camera orbits, then the airframe explodes (lid lifts, avionics stack rises, arms slide out, pods drop, props lift and turn) | pinned 150 vh, tied to scroll; renders only on scroll, never idle | smoothstep over 22–66% of the pin | shows how the drone is built, layer by layer |
| Drone callouts: numbered DM Mono labels fade in one by one and track their parts with 1 px leaders (numbered tags on phones) | pin progress 60–90% | 80 ms ramp each, staggered | names each part once the explode has settled |
| SEQ 01 Orbit → 02 Explode → 03 Identify readout, 1 px progress bar, percentage | pin progress | instant | tells the visitor where they are in the sequence |
| CAD fallback hotspots: open a caption card on hover, focus or click | input | 180 ms | the same information without WebGL |
| Mission schematics: the step in the middle of the viewport lights up; paths draw; earlier steps stay at 40%; downwash dashes flow on step 2 | IntersectionObserver per step | 900 ms expo.out draw, 800 ms fade | shows each mission's logic one step at a time |
| Telemetry Gantt: bars grow left to right in sequence, the fill washes up to week 11, then the NOW marker appears | section enters (30% visible) | 700 ms each, 50 ms stagger; fill 1.4 s; NOW at 1.5 s | makes "where we are" obvious |
| Gallery ring spin-up | load | 1.4 s expo.out | tells the visitor the ring rotates |
| Ring rotate: drag with inertia, wheel, arrows, buttons; snap to nearest frame | input | 0.45–1.2 s expo.out | direct manipulation with a soft landing |
| Album change: surviving cards glide to their new slot, others fade (polar FLIP); grid uses GSAP Flip | chip click | 0.8 s expo.out | keeps orientation while the set changes |
| Orbit → Index: each visible card FLIPs from its projected box into the contact sheet | toggle | 0.8 s expo.out | the same photos, rearranged |
| Lightbox shared-element (ghost image grows from the card or tile, and returns on close) | click / Enter | 0.55 s expo.out | keeps the visitor oriented |
| Reduced motion | `prefers-reduced-motion` (or `?motion=reduce` for testing) | fades only | no Lenis, parallax, scrub or pin; everything is drawn in its final state; the drone page shows the CAD render with hotspots and all mission steps lit; the gallery shows the grid only |

## Performance
| Page | Own JS (unminified) | Vendor JS (min) | Key assets |
|---|---|---|---|
| index.html | main 4.8 KB + home 4.4 KB ≈ **9 KB** | gsap 72 + ScrollTrigger 43 + MotionPath 22 + Lenis 13 ≈ 150 KB | logo PNG 46 KB, CAD 800 w 16 KB (lazy), content 9 KB |
| drone.html | main 6.5 + drone 8.5 ≈ **15 KB**, plus drone3d 18.4 KB loaded lazily ≈ **33 KB** | gsap + ScrollTrigger + Lenis ≈ 129 KB, plus Three.js r160 module (about 670 KB unminified source, fetched only 800 px before the scene and only on capable devices) | CAD 41 KB (fallback only), 7 component JPGs (lazy) |
| gallery.html | main 4.8 + gallery 19.8 ≈ **25 KB** | gsap + ScrollTrigger + Flip + Lenis ≈ 154 KB | manifest 47 KB (with LQIPs), about 39 KB per 800 w JPG, loaded only as frames enter the ring, or lazy in the grid |

CSS: `orbital.css` 30 KB shared by all pages, plus `drone.css` 24 KB on the drone page (unminified). Fonts: three Google families, `display=swap`.

- **WebGL on the drone page only.** Three.js is imported dynamically when the breakdown comes within 800 px of the viewport, and only when `ORB.canRich()` is true: no reduced motion, not a low-power device (`deviceMemory` ≤ 2, ≤ 2 cores or Save-Data), and WebGL is available. Otherwise, or if loading fails, the page shows the CAD render with hotspots. Test switches: `?motion=reduce`, `?power=low`, `?webgl=off`.
- **Drone scene rendering:** DPR is capped at 1.75 (1 on low power). Frames render on demand when scroll progress changes, never in an idle loop. Rendering stops when the scene is off-screen or the tab is hidden. All geometry is procedural, so there is no model download.
- **Home and Gallery:** inline SVG and CSS 3D transforms only. The gallery ring re-renders only when it moves, and the orbit satellite pauses when the hero leaves the viewport.
- **Mobile:** below 900 px the 3D breakdown keeps its pin but swaps the labels for numbered tags on the parts, with a compact two-column parts list. The CAD fallback stacks the plate above the list. The mission schematic stays sticky above its steps, and the Gantt scrolls sideways inside its frame. The ring shows 8 frames at 390 px, and the album chips scroll sideways. The hero headline comes first, then the ISDC card, with the orbit figure underneath.
