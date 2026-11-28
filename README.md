# Team COSMOS website

The official website of **Team COSMOS**, the NMIT Space Robotics Society at Nitte Meenakshi Institute of Technology, Bengaluru.

| Folder | What it is |
|---|---|
| `site/` | The production website: Astro + TypeScript + Tailwind, with Sanity CMS behind `/admin`, deployed on Vercel |
| `prototypes/` | Phase 2 design prototypes (static HTML). Variant C, "Orbital Minimal", was chosen |
| `docs/` | Research brief, design comparison, screenshots, and (soon) the design system and admin guide |
| `assets/` | Source brand files (logo, drone CAD render) |

## Run the site locally

```bash
cd site
npm install
npm run dev        # http://localhost:4321
```

Without Sanity credentials the site builds from local seed content in `site/src/content/seed`. See `site/README.md` for Sanity and Vercel setup.

## View the prototypes

```bash
python -m http.server 5173 --directory prototypes
```

Then open http://localhost:5173/.

#SpaceRoboticsSociety #ISDC2027 #SprosWeek
