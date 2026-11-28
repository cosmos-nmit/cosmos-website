/* Seed Mission Log posts (replace or extend from /admin once Sanity is connected).
   Every fact here comes from the SDDR; dates are on or before 28 Nov 2026. */
import type { Post } from '@/lib/types';

const p = (text: string) => ({ _type: 'block', style: 'normal', children: [{ _type: 'span', text }] });
const h2 = (text: string) => ({ _type: 'block', style: 'h2', children: [{ _type: 'span', text }] });
const author = { name: 'Team COSMOS', role: 'Brand & Outreach' };
const img = (src: string, alt: string, w = 1400, h = 933) => ({ src, alt, w, h });

export const posts: Post[] = [
  {
    slug: 'two-pilots-one-drone',
    title: 'Two pilots, one drone: bench-testing the handover',
    excerpt: 'ISDC rules give the spotter final authority. Here is how Pilot B takes control in under half a second.',
    cover: img('/media/gallery/isdc27-build-01.jpg', 'Bench test in the R&D lab'),
    author,
    publishedAt: '2026-11-24T10:00:00+05:30',
    tags: ['Build log', "ISDC'27"],
    featured: true,
    buildWeek: 11,
    subsystem: 'Flight Operations',
    readingMinutes: 4,
    body: [
      p('At ISDC 2027, Pilot A flies from an isolated base station using only live video and telemetry. Pilot B, the spotter, stands in the field with line of sight and can take control, land or stop the motors at any moment.'),
      h2('The hardware'),
      p("Pilot A's DBR4 receiver feeds the Pixhawk's first RC input. Pilot B's RP1 receiver feeds a second input configured with priority. Each link has its own ASCON-128 key, so neither transmitter can be confused with the other."),
      h2('The protocol'),
      p('Pilot B flips a dedicated takeover switch and flies directly, with no action needed from Pilot A. The call-outs are fixed: "I have control", then "You have control" when it is handed back. Land and kill switches sit on Pilot B\'s transmitter too.'),
      p('We bench-tested the handover with the propellers removed. Pilot B takes control in under 0.5 s. Next, we rehearse it in tethered and free flight before every mission.'),
    ],
  },
  {
    slug: 'carbon-arms-printed-pods',
    title: 'Why carbon tubes and printed pods',
    excerpt: 'The airframe trades a little elegance for a lot of repairability. A crash costs us a tube, not a frame.',
    cover: img('/media/gallery/isdc27-build-02.jpg', 'Fuselage fresh off the printer', 1400, 787),
    author,
    publishedAt: '2026-11-10T10:00:00+05:30',
    tags: ['Build log'],
    buildWeek: 10,
    subsystem: 'Airframe & Mechanical',
    readingMinutes: 3,
    body: [
      p('The drone is a quadcopter in X-configuration. Its central fuselage is 3D-printed in Bambu Lab PLA Matte and houses the flight electronics and battery under a fastened, removable top cover.'),
      p('Four arms cut from 12 × 10 mm carbon-fibre tube join the fuselage to printed motor pods, which double as landing feet. Round tubes give high bending stiffness for their mass and can be swapped in minutes after a crash.'),
      h2('Mass budget'),
      p('The rulebook caps take-off mass at 2 kg. Our estimate is 1.8 kg all-up, leaving about 200 g of margin for wiring and payload hardware. Every part is weighed on arrival.'),
    ],
  },
  {
    slug: 'deep-tech-summit-2026-recap',
    title: 'Deep Tech Innovation Summit 2026: 300+ people, two days',
    excerpt: 'A look back at the biggest event COSMOS helped run this year.',
    cover: img('/media/gallery/deeptech-2026-01.jpg', 'Packed hall for the keynote'),
    author,
    publishedAt: '2026-10-14T10:00:00+05:30',
    tags: ['Events', 'Outreach'],
    readingMinutes: 2,
    body: [
      p('On 9–10 October 2026, more than 300 participants joined the Deep Tech Innovation Summit at NMIT, the largest of our three 2026 events after FPV Drone Racing in March and SpaceVerse in August.'),
      p('Photos from both days are in the gallery. Replace this seed post with the full recap from /admin.'),
    ],
  },
];
