# Team COSMOS website: research brief (Phase 1)

*Prepared 28 Nov 2026. These references are for inspiration only. No layout, artwork, copy or code is to be copied.*

**How this was researched:** pages were fetched as text and HTML, and Awwwards listings, studio case studies and press were cross-checked. The motion on these sites was not watched in a real browser, so the notes on motion are inferences from markup and from write-ups. They are marked *(inferred)*.

---

## 1. The client's references

### EnduroSat: Space Service, endurosat.com/space-service
*Built by Kreativa Studio and RISE2 Studio. Awwwards Honorable Mention, Aug 2024 (tagged Parallax, Scrolling, 3D, Transitions).*

- **Why it works:** the page reads as a full mission sales pitch, told in this order:
  1. Challenge and Solution.
  2. "Your mission in two steps".
  3. A 0–6-month timeline.
  4. A specs panel with **real units** (4.2 A, 100 Mbps, 30 dBm).
  5. A cost-comparison bar.
  6. Track-record counters.
  7. A logo wall whose last tile is **"You?"**, which links to contact.
- **Motion** *(inferred)*: parallax on the 3D product renders, numbers that count up, and draggable carousels with "Drag" labels.
- **Colour:** black with an electric blue accent. It feels clinical and confident.
- **What to take:** real-unit spec readouts, a numbered "mission in N steps" structure, and a "You?" tile on the sponsor wall.

### Turion Space, turionspace.com
*Built in Framer by wild; brand, renders and photography by Buck.*

- **Why it works:**
  - **Numbered section labels** (001, 003, 004…) make the page read like a spec sheet.
  - The story runs in three tenses: *today* (mission areas), *proven* (stats), *future* (vision).
  - It sells capability through a **telemetry panel** with readouts such as 7.66 km/s and 99.2%, and status tags like LIVE and DETECTED.
- **Type** (confirmed from CSS): Funnel Display and Funnel Sans, with Chivo Mono and Fragment Mono for readouts. Small mono labels sit against very large display type.
- **Colour** (confirmed): black and white with **terracotta (#D17F62), sand and bone** accents. It is warm and cinematic, not neon sci-fi.
- **What to take:** a mono HUD for drone telemetry, mission-log section numbering, and the warm Mars palette. Our logo already has that palette.

### Radiology Advanced, radiology-advanced.com
*A teleradiology firm, not a space company; the client likely chose it for craft. Built with Astro and Lenis. German Design Award winner.*

- **Why it works:**
  - **Calm, weighted scrolling** (Lenis).
  - A pinned stats sequence where cards slide along a track *(inferred from `data-stats-animate-*` hooks)*.
  - Images revealed through masks.
  - Lazy-loaded ambient videos ("glut" and "kosmos") of a cosmic glow running behind the content.
  - Abstract value turned into an **interactive calculator** with its assumptions shown.
  - A bento grid that explains the system.
- **Colour:** off-white and near-black with **ember-orange** accents (#FA6C41, #D94E1F) and cream. This is very close to the COSMOS palette.
- **What to take:**
  - Weighted Lenis scrolling and an ambient glow backdrop, which give depth without heavy WebGL.
  - A bento grid for the drone's subsystems.
  - An interactive "trade-off" widget: drag the payload mass and watch the thrust margin and flight time change, with the assumptions stated.

---

## 2. Further references

| # | Site | Source / studio | Standout technique | How COSMOS can adapt it (not copy it) |
|---|---|---|---|---|
| 1 | [Vast](https://vastspace.com) | Awwwards SOTD, Apr 2026 · Antinomy (Webflow + Three.js) | Interactive WebGL tour of the Haven-1 station, moving from outside to inside | Orbit the drone, then push the camera into the avionics bay to reveal the Pixhawk, ESC and receivers |
| 2 | [Stoke Space](https://stokespace.com) | (award not verified) | Full-bleed video hero, then a labelled "anatomy" of the vehicle | Leader-line callouts on the CAD render, positioned from our SDDR figure |
| 3 | [Portal Space Systems](https://portalsystems.space) | Awwwards HM, Aug 2025 · O0 | Scroll storytelling built from pre-rendered Blender stills and short loops | Pre-rendered subsystem loops instead of live 3D on mobile |
| 4 | [NASA Eyes: Mars 2020 EDL](https://eyes.nasa.gov/apps/mars2020) | NASA/JPL | Real-time 3D simulation tied to a timeline of mission phases | Mission diagrams as scroll-scrubbed phases: approach, sample, image, deploy |
| 5 | [SpaceX ISS Docking Sim](https://iss-sim.spacex.com) | SpaceX | Minimal HUD showing range, rate and attitude errors | Mono telemetry overlay: altitude AGL, battery, link and mission status |
| 6 | [Apple AirPods Pro](https://www.apple.com/airpods-pro/) | Apple | Image sequences scrubbed by scroll; part-by-part "closer look" | When real CAD exports exist, a 120–180-frame WebP sequence of the drone assembling |
| 7 | [Apple Vision Pro](https://www.apple.com/apple-vision-pro/) | Apple | Exploded technical views with short captions | Build breakdown in layers (frame, power, compute, links, payload), each with one caption |
| 8 | [Igloo Inc](https://www.igloo.inc) | Awwwards Site of the Year 2024 · abeto + Bureaux | One real-time 3D world that changes on scroll; navigation stays simple | One shared atmospheric Mars backdrop that ties every section together |
| 9 | [Unseen Studio](https://unseen.co) | Studio site | "Drag to explore" world with click-and-hold interaction | Gallery as a draggable "field site" of photos |
| 10 | [Codrops: Infinite Canvas](https://tympanus.net/codrops/2026/01/07/infinite-canvas-building-a-seamless-pan-anywhere-image-space/) | Codrops tutorial, Jan 2026 | WebGL image space that pans endlessly in every direction | Technical base for an infinite gallery canvas (our own implementation) |
| 11 | [Obys "Grids"](https://grids03.obys.agency) | Awwwards SOTD and Dev Award, Nov 2026 · Obys | Strict grid with WebGL hover distortion and strong loading states | Blueprint-style grid with a restrained hover distortion |
| 12 | [Lusion](https://lusion.co) | Studio, Bristol | Real-time 3D craft: lighting, materials and transitions | Quality benchmark for the hero's lighting, not its layout |
| 13 | [Lemonade](https://www.lemonade.com) | (fetch blocked; reported in viewBox newsletter) | Brand line drawings that guide the reader down the page | SVG schematics drawn on scroll: flight path, RF links, power bus |

---

## 3. Motion patterns worth using for COSMOS

1. **A brand-led hero with a live "next mission" card.** COSMOS is the headline. A compact ISDC'27 card ticks down with mono digits and a status tag, so it feels alive without taking over the page.
2. **A build breakdown with leader-line callouts or an exploded view.** It explains the drone part by part, using the callout positions already in our SDDR figure.
3. **SVG path-drawing for mission diagrams.** It is very light, sharp at any size, and shows the logic step by step: approach, then sample, deploy and survey.
4. **Telemetry counters and HUD readouts that run when they enter view.** They make the real specs (1.8 kg, 935KV, 2:1 thrust) feel tangible.
5. **A timeline where scroll drives the progress bar.** The 21-week Gantt fills to "this week". Done, critical and float bars are coloured exactly as in the SDDR.
6. **A gallery with shared-element transitions.** A thumbnail grows into the lightbox, which keeps the visitor oriented. Drag, swipe and keys all work.
7. **Masked split-text reveals on headings, used sparingly.** They set a rhythm at very little cost.
8. **One ambient backdrop** (starfield, Mars glow or orbits) so the site feels like one world.

## 4. Anti-patterns to avoid

- **Scroll-jacking or forced snapping:** it breaks trackpads, keyboards and screen readers. Pinned sections stay short, and scrolling always moves the page.
- **Motion with no meaning:** if an animation doesn't explain, guide or reward, cut it.
- **Heavy 3D or video on mobile:** ship a static poster, fewer particles or a lower DPR, and lazy-load WebGL only after the hero has painted.
- **Loading screens:** the hero must be readable within about 2 s, so there is no preloader gate.
- **Ignoring `prefers-reduced-motion`:** fall back to fades only, with no parallax or scrubbing.
- **Low-contrast text over moving backgrounds:** use scrims, and check AA on the worst frame.
- **Over-relying on a CAD render:** we have one render now. Design so real photos and orthographic shots can drop in later without a redesign.

## 5. What this means for the three variants

- **A, Mission Control:** Turion's telemetry, the SpaceX HUD and Vast's 3D tour. A procedural 3D drone in Three.js that explodes on scroll, and a WebGL infinite-canvas gallery.
- **B, Red Planet Editorial:** EnduroSat's pacing, Radiology Advanced's ember palette, and editorial kinetic type. Mission chapters scroll horizontally, and the gallery is a 3D depth corridor.
- **C, Orbital Minimal:** Lemonade-style line drawing, Obys's grid discipline, and minimal weight. SVG orbits draw on scroll, the Gantt is an orbit timeline, and the gallery is a CSS 3D orbital carousel.
