/* Local seed content: used when Sanity is not configured, and as the import source for Sanity.
   Facts come from the team's SDDR (Dec 2026) and the website brief. Don't invent results or awards. */
import type { HomePage, SiteSettings, Competition, Team, EventItem, Sponsor, PressMention } from '@/lib/types';

export const settings: SiteSettings = {
  title: 'Team COSMOS',
  tagline: 'Student engineers, building robots for other worlds.',
  description:
    'Team COSMOS is the NMIT Space Robotics Society: students at Nitte Meenakshi Institute of Technology, Bengaluru, who design, build and fly space-robotics systems.',
  email: 'cosmos.rai@nmit.ac.in',
  instagram: 'https://www.instagram.com/cosmos.nmit/',
  linkedin: 'https://www.linkedin.com/company/cosmos-nmit/',
  research: 'https://doi.org/10.1109/ICDSNS65743.2025.11168561',
  hashtags: ['#SpaceRoboticsSociety', '#ISDC2027', '#SprosWeek'],
  brochureUrl: undefined,
  memberCount: 80,
  nav: [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Team', href: '/team' },
    { label: "ISDC'27", href: '/isdc-2027' },
    { label: 'Competitions', href: '/competitions' },
    { label: 'Events', href: '/events' },
    { label: 'Mission Log', href: '/blog' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Sponsors', href: '/sponsors' },
    { label: 'Join', href: '/join' },
  ],
};

export const home: HomePage = {
  announcement: { enabled: false, text: '', href: '' },
  heroEyebrow: 'Team COSMOS · NMIT Space Robotics Society',
  heroLede: 'We design, build and fly space-robotics systems at Nitte Meenakshi Institute of Technology, Bengaluru.',
  primaryCta: { label: 'Explore our work', href: '#about' },
  secondaryCta: { label: 'Join the crew', href: '/join' },
  showNextMission: true,
  statementNote: 'Right now that means one quadcopter, built over a 21-week plan, for the SPROS International Space Drone Challenge 2027.',
  stats: [
    { value: 1.8, suffix: ' kg', label: 'All-up weight', decimals: 1 },
    { value: 21, label: 'Week build plan' },
    { value: 550, suffix: '+', label: 'Event participants in 2026' },
  ],
  sections: { spros: true, missionLog: true, sponsors: true, join: true },
};

export const competitions: Competition[] = [
  {
    slug: 'isdc-2027',
    name: 'SPROS International Space Drone Challenge 2027',
    shortName: "ISDC'27",
    organiser: 'Space Robotics Society (SPROS)',
    url: 'https://roverchallenge.org/isdc',
    startDate: '2027-02-01',
    endDate: '2027-02-02',
    countdownTo: '2027-02-01T09:00:00+05:30',
    venue: 'Dayananda Sagar University, Bengaluru',
    status: 'in-progress',
    statusNote: 'In fabrication',
    vehicle: 'Quadcopter (name TBC): X-frame, ≈1.8 kg, Pixhawk 6C Mini',
    summary:
      'A Mars-analogue drone challenge: a Science Mission (atmospheric sampling, terrain imaging, sensor deployment into a 30 cm zone) and a Technology Mission (non-contact solar-panel cleaning and a 50 m survey).',
    results: [],
    albumSlug: 'isdc27-build',
    page: '/isdc-2027',
    isNextMission: true,
    body: [
      { _type: 'block', style: 'normal', children: [{ _type: 'span', text: 'ISDC 2027 simulates the work a drone would do on Mars. Pilot A flies from an isolated base station on live video and telemetry, while Pilot B, the spotter, keeps line of sight with final authority to take over, land or stop the motors.' }] },
      { _type: 'block', style: 'normal', children: [{ _type: 'span', text: 'Our System Design and Development Review (SDDR) goes to the organisers in December 2026. Fabrication and integration are under way in the NMIT R&D lab, followed by avionics testing, field testing and validation before the finals on 1–2 February 2027.' }] },
    ],
  },
];

/* IRoC-U 2026. Source: the team's proposal report (Team COSMOS, Dec 2025).
   Dates, venue and outcome are still to be confirmed by the team. */
const p = (text: string) => ({ _type: 'block', style: 'normal', children: [{ _type: 'span', text }] });
const h2 = (text: string) => ({ _type: 'block', style: 'h2', children: [{ _type: 'span', text }] });
competitions.push({
  slug: 'iroc-u-2026',
  page: '/iroc-u-2026',
  name: 'ISRO Robotics Challenge – URSC 2026',
  shortName: 'IRoC-U 2026',
  organiser: 'ISRO U R Rao Satellite Centre (URSC)',
  startDate: '2025-12-01',
  status: 'completed',
  statusNote: 'Proposal round · Dec 2025',
  vehicle: 'ASCEND: autonomous Quad-X micro-UAV, 1.67 kg, Jetson Orin Nano + Pixhawk 6C Mini',
  summary:
    'ASCEND, our autonomous micro-UAV for GPS-denied exploration of a Mars-like arena: it downloads target features, searches, detects and logs them, then lands on its base to recharge and fly a second sortie.',
  results: [],
  body: [
    h2('The mission'),
    p('The ASCEND mission asks for an autonomous micro-UAV under 2 kg that explores a GPS-denied, Mars-like environment with no external navigation aids: no GNSS, pseudolites or reflectors. It flies four autonomous phases. Seeding: download target features from the base. Search: traverse the arena to find specific geological features. Detection: log their coordinates relative to the start point and capture verification images. Return: land precisely on the base station for autonomous charging and data transfer.'),
    h2('The rotorcraft'),
    p('ASCEND is a quadcopter in X-configuration on a 450 mm wheelbase, about 1.67 kg all-up. Four 2807 900KV motors turn 9-inch (9045) propellers from a 4S 4200 mAh LiPo, for 13–14 minutes of hover and slow cruise. We chose a quad over a hexacopter to stay well under the mass limit, and 900KV motors on 4S for the crisp throttle response autonomous hovering needs.'),
    p('Control is split into two tiers. A Pixhawk 6C Mini is the reflex system, running motor mixing and attitude loops at 400 Hz and above. An NVIDIA Jetson Orin Nano is the brain, running visual-inertial odometry, path planning and object detection, and sending setpoints to the Pixhawk over MAVLink at 921600 baud so pose estimates arrive in under 10 ms.'),
    h2('Navigating without GPS'),
    p('An Intel RealSense D435i depth camera feeds visual-inertial odometry on the Jetson. A TF-Luna LiDAR gives precise altitude for terrain following and landing, and an optical-flow sensor measures ground velocity to stop drift. ROS 2 ties the onboard software together, and YOLOv8 runs target detection at the edge.'),
    h2('What is new in our approach'),
    p('Dual-layer navigation. The Jetson runs a high-fidelity VIO pipeline for mapping, while an optical-flow sensor wired straight to the flight controller is a hardware safety net. If the Jetson crashes or VIO drifts over featureless sand, a watchdog hands control to the flow sensor within half a second and the drone holds position instead of flying away.'),
    p('Vision-aligned contact-pad docking. Instead of pogo pins that need millimetre precision, the dock uses large planar contact pads and ArUco markers. A downward camera estimates position and yaw, so the precision lives in software, not in a fragile mechanism.'),
    p('Twin-sortie energy management. The base station doubles as an actively cooled charging chamber for a fast 3C charge, enabling a 12-minute and a 9-minute flight with a 20-minute turnaround: twice the chances to score inside the time limit.'),
    p('Edge-native seeding. The drone matches features against the downloaded seed images on board and sends back only the verified result, a few kilobytes instead of a video stream, so scoring survives a noisy RF environment.'),
    h2('Built to fail safely'),
    p('A hierarchical failsafe covers the critical cases autonomously: VIO loss switches to FlowHold and lands; low battery triggers a smart return to base; critical voltage lands immediately; a geofence a metre inside the arena wall brakes the drone; and a lost propeller disarms the motors. A remote kill switch remains as the last resort.'),
  ],
});

export const team: Team = {
  advisor: { name: 'Dr. Prashanth N', role: 'Faculty Advisor · HoD, Robotics & AI, NMIT' },
  captain: { name: 'Darren John Fernandes', role: 'Team Captain' },
  vice: { name: 'Arnav Kumar', role: 'Vice Captain · Software Lead' },
  groups: [
    { name: 'Electrical & Electronics', members: [{ name: 'Amogh D Pinglay', role: 'E&E Lead' }, { name: 'Aaditya A Wol', role: 'E&E Lead' }, { name: 'Atharva Singh Bisht', role: 'E&E Lead' }] },
    { name: 'Software', members: [{ name: 'Arnav Kumar', role: 'Software Lead' }] },
    { name: 'Mechanical', members: [{ name: 'Manish Omprakash', role: 'Mechanical Lead' }, { name: 'Kheezar Ali', role: 'Mechanical Lead' }] },
    { name: 'UAV Design', members: [{ name: 'Ajay C A', role: 'UAV Design Lead' }] },
    { name: 'Life Sciences', members: [{ name: 'Nishant Devadiga', role: 'Life Sciences Lead' }] },
    { name: 'Sponsorship & Finance', members: [{ name: 'Kotresh', role: 'S&F Lead' }, { name: 'Sumukha R', role: 'S&F Lead' }] },
    { name: 'Brand & Outreach', members: [{ name: 'Tanvi Vuppuluri', role: 'Brand & Outreach Lead' }, { name: 'Ananya K G', role: 'Graphic design' }, { name: 'Krishna Kanta Sahu', role: 'Media' }] },
  ],
};

export const events: EventItem[] = [
  { slug: 'fpv-drone-racing-2026', name: 'FPV Drone Racing', date: '26 Mar 2026', isoDate: '2026-03-26', metric: '110+', metricLabel: 'participants', albumSlug: 'fpv-racing-2026', summary: 'A first-person-view drone race at NMIT, through gates and around the arena.' },
  { slug: 'spaceverse-2026', name: 'SpaceVerse 2026', date: '22 Aug 2026', isoDate: '2026-08-22', metric: '140', metricLabel: 'registrations', albumSlug: 'spaceverse-2026', summary: 'A day of talks and activities on space science and exploration.' },
  { slug: 'deep-tech-summit-2026', name: 'Deep Tech Innovation Summit 2026', date: '9–10 Oct 2026', isoDate: '2026-10-09', metric: '300+', metricLabel: 'participants', albumSlug: 'deeptech-2026', summary: 'A two-day summit on deep-tech innovation, from robotics to space systems.' },
  { slug: 'workshop-drones-for-space', name: 'Workshop: Drones for Space Exploration', date: 'Early Jan 2027', isoDate: '2027-01-05', upcoming: true, summary: 'Hands-on session for first- and second-year students: multirotor basics, FPV simulator flying and the ISDC missions.' },
  { slug: 'school-outreach-flying-on-mars', name: 'School outreach: Flying on Mars', date: 'Mid Jan 2027', isoDate: '2027-01-15', upcoming: true, summary: 'A talk and live demonstration at a Bengaluru school on planetary exploration, drones and careers in space robotics.' },
  { slug: 'open-lab-day-2027', name: 'Open lab day', date: 'Late Jan 2027', isoDate: '2027-01-27', upcoming: true, summary: 'The drone and ground station shown to NMIT visitors, with SPROS and ISDC information on display.' },
];

/* Logos are uploaded in Sanity (official files from each sponsor). Until then the name is shown as text. */
export const sponsors: Sponsor[] = [
  { name: 'SolidWorks', tier: 'Technical Partner', url: 'https://www.solidworks.com' },
  { name: 'Altium', tier: 'Technical Partner', url: 'https://www.altium.com' },
  { name: 'Ansys', tier: 'Technical Partner', url: 'https://www.ansys.com' },
];

export const press: PressMention[] = [];
