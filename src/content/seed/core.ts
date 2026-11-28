/* Local seed content: used when Sanity is not configured, and as the import source for Sanity.
   Facts come from the team's SDDR (Dec 2026) and the website brief. Don't invent results or awards. */
import type { SiteSettings, Competition, Team, EventItem, Sponsor, PressMention } from '@/lib/types';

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
    isNextMission: true,
    body: [
      { _type: 'block', style: 'normal', children: [{ _type: 'span', text: 'ISDC 2027 simulates the work a drone would do on Mars. Pilot A flies from an isolated base station on live video and telemetry, while Pilot B, the spotter, keeps line of sight with final authority to take over, land or stop the motors.' }] },
      { _type: 'block', style: 'normal', children: [{ _type: 'span', text: 'Our System Design and Development Review (SDDR) goes to the organisers in December 2026. Fabrication and integration are under way in the NMIT R&D lab, followed by avionics testing, field testing and validation before the finals on 1–2 February 2027.' }] },
    ],
  },
];

export const team: Team = {
  advisor: { name: 'Dr. Prashanth N', role: 'Faculty Advisor · HoD, Robotics & AI, NMIT' },
  captain: { name: 'Darren J. Fernandes', role: 'Team Captain' },
  vice: { name: 'Arnav Kumar', role: 'Vice Captain · Software Lead' },
  groups: [
    { name: 'Airframe & Mechanical', members: [{ name: 'Ajay C A', role: 'UAV Design Lead' }, { name: 'Chaitanya', role: 'CAD design' }, { name: 'Shaun Kester Vincent', role: 'Mechanical development' }] },
    { name: 'Flight Operations', members: [{ name: 'Ajay C A', role: 'Pilot A' }, { name: 'Darshan S', role: 'Pilot B, spotter' }, { name: 'Sai Parin', role: 'Co-pilot, flight logs' }] },
    { name: 'Electrical & Electronics', members: [{ name: 'Amogh D Pinglay', role: 'Communication systems' }, { name: 'Aaditya A Wol', role: 'Sensors & flight-controller wiring' }, { name: 'Atharva Singh Bisht', role: 'Integration & testing' }, { name: 'Melwyn Leon', role: 'Integration & testing' }, { name: 'Sumukha R', role: 'Power & battery management' }] },
    { name: 'Software', members: [{ name: 'Arnav Kumar', role: 'Software Lead' }, { name: 'Nishant Devadiga', role: 'Integration & flight-control support' }] },
    { name: 'Sponsorship & Finance', members: [{ name: 'Sumukha R', role: 'Sponsorship & Finance Lead' }, { name: 'Tanmay Tushit', role: 'Sponsor coordination' }] },
    { name: 'Brand & Outreach', members: [{ name: 'Tanvi Sri Dhruthi Vuppuluri', role: 'Brand & Outreach Lead' }, { name: 'Krishna Kanta Sahu', role: 'Content & videography' }, { name: 'Akshara M A', role: 'Social media & PR' }] },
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
