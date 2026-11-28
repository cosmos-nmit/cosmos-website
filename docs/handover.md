# Handover: what the team still needs to provide

All of these can be added from `/admin` once Sanity is connected, unless the item says otherwise.

## Decisions and facts
- [ ] **Domain name.** Point it at Vercel and set `PUBLIC_SITE_URL` (see `site/README.md` §3).
- [ ] **Drone name.** Currently "Drone name TBC" in `site/src/content/seed/drone.ts`, the ISDC'27 page and the SDDR.
- [ ] **Faculty advisor's spelling.** The org chart says "Dr. Prashant N."; the SDDR and the site say "Dr. Prashanth N". Confirm which is correct.
- [ ] **Telemetry radio band.** "TBC" in the comms table, as in the SDDR.
- [ ] **IEEE paper citation.** The title, authors and venue for /research. Only the DOI is shown today.
- [ ] **IRoC-U 2026 facts:** the dates, venue, how far the team progressed, and any result. Today the site shows the proposal stage (Dec 2025), marked "completed" with no result. The organiser is listed as ISRO's U R Rao Satellite Centre; confirm it. IRoC/ASCEND photos would be welcome too.
- [ ] **Current build week.** Update `currentWeek` in `drone.ts` as the 21-week plan advances. It drives the NOW markers.

## Brand and media
- [ ] **High-resolution logo**, ideally SVG. The current file is only 387 px wide.
- [ ] **Sponsor logos:** the official SolidWorks, Altium and Ansys files from each sponsor's brand kit or contact (SVG preferred). Upload them under Sponsors.
- [ ] **Sponsorship brochure (PDF).** Upload it under Site settings, and the "Download brochure" button appears.
- [ ] **Team photos:** a square portrait for each member (Team page).
- [ ] **Drone photos:** front, side, top and isometric views of the built drone. These replace the CAD render where useful.
- [ ] **Event photos:** for FPV Drone Racing, SpaceVerse 2026 and the Deep Tech Innovation Summit. The 38 gallery images today are **generated placeholders** marked "PLACEHOLDER".
- [ ] **Event write-ups.** The seed posts are short and built from SDDR facts; replace or extend them.

## Accounts (a team admin must do these, not a developer)
- [ ] Create the **Sanity** project (Free plan) and invite members (`site/README.md` §2).
- [ ] Import the starter content: `node --experimental-strip-types scripts/export-seed.ts`, then `npx sanity dataset import seed.ndjson production --replace`.
- [ ] Create the **Vercel** project from `cosmos-nmit/cosmos-website`, with Root Directory `site`, and add the env vars.
- [ ] Create the **Vercel Deploy Hook**, add it to the Sanity webhook and to the GitHub secret `VERCEL_DEPLOY_HOOK`.
- [ ] Optional: a **Sanity write token** (`SANITY_API_WRITE_TOKEN`) so the contact form saves messages to the inbox.
- [ ] Optional: the **Sanity Growth plan**, if you want server-enforced Editor roles (see the admin guide).
