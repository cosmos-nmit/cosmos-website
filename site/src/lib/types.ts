/* Shared content types. Sanity GROQ projections (src/lib/sanity/queries.ts) and the
   local seed files (src/content/seed) both return exactly these shapes. */

export interface Img {
  src: string;          // absolute Sanity CDN URL or a /media/... path
  alt: string;
  w: number;
  h: number;
  lqip?: string;        // tiny blurred data URI for blur-up loading
  caption?: string;
  credit?: string;
  sanity?: boolean;     // true when src is a Sanity CDN URL (supports ?w=&auto=format)
}

export interface SiteSettings {
  title: string;
  tagline: string;
  description: string;
  email: string;
  instagram: string;
  linkedin: string;
  research: string;
  hashtags: string[];
  brochureUrl?: string;
  ogImage?: Img;
  memberCount: number;
  nav: NavItem[];          // approximate size of the society, shown as "80+"
}

export interface NavItem { label: string; href: string }
export interface Cta { label: string; href: string }
export interface HomeStat { value: number; suffix?: string; label: string; decimals?: number }
export interface HomePage {
  announcement?: { enabled: boolean; text: string; href?: string };
  heroEyebrow: string;
  heroLede: string;
  primaryCta: Cta;
  secondaryCta: Cta;
  showNextMission: boolean;
  statementNote: string;
  stats: HomeStat[];           // shown after the automatic "80+ members" stat
  sections: { spros: boolean; missionLog: boolean; sponsors: boolean; join: boolean };
}

export type CompetitionStatus = 'upcoming' | 'in-progress' | 'completed';

export interface Competition {
  slug: string;
  name: string;
  shortName: string;           // e.g. ISDC'27
  organiser?: string;
  url?: string;
  patch?: Img;
  startDate: string;           // ISO date
  endDate?: string;
  countdownTo?: string;        // ISO datetime for the countdown
  venue?: string;
  status: CompetitionStatus;
  statusNote?: string;         // e.g. "In fabrication"
  vehicle?: string;            // drone/robot used
  summary: string;
  results?: string[];
  body?: PortableText;
  albumSlug?: string;
  isNextMission?: boolean;
  page?: string;               // custom showcase page, e.g. /isdc-2027 (else /competitions/<slug>)
}

export type PortableText = any[]; // Portable Text blocks (rendered by src/lib/portableText.ts)

export interface Author { name: string; role?: string; avatar?: Img }

export type PostTag = 'Build log' | 'Events' | 'Research' | 'Outreach' | "ISDC'27";
export const POST_TAGS: PostTag[] = ['Build log', 'Events', 'Research', 'Outreach', "ISDC'27"];

export interface Post {
  slug: string;
  title: string;
  excerpt: string;
  cover: Img;
  author: Author;
  publishedAt: string;          // ISO datetime
  tags: PostTag[];
  featured?: boolean;
  buildWeek?: number;           // 1–21: links the post to the ISDC'27 build timeline
  subsystem?: string;           // e.g. "Mechanical"
  body: PortableText;
  readingMinutes: number;
  seo?: { title?: string; description?: string; image?: Img };
}

export interface PressMention { title: string; outlet: string; url: string; date: string }

export interface Album { slug: string; title: string; date?: string; cover?: Img; competitionSlug?: string; description?: string }

export interface GalleryItem extends Img {
  id: string;
  album: string;                // album slug
  type: 'photo' | 'video';
  videoUrl?: string;            // mp4 / YouTube URL for video items
  src800?: string;              // 800px rendition (seed only; Sanity uses ?w=800)
}

export interface Member { name: string; role: string; photo?: Img; linkedin?: string }
export interface TeamGroup { name: string; members: Member[] }
export interface Team {
  advisor: Member;
  captain: Member;
  vice: Member;
  groups: TeamGroup[];
}

export interface EventItem {
  slug: string;
  name: string;
  date: string;                 // display string, e.g. "26 Mar 2026"
  isoDate: string;
  metric?: string;
  metricLabel?: string;
  summary?: string;
  albumSlug?: string;
  upcoming?: boolean;
}

export type SponsorTier = 'Platinum' | 'Gold' | 'Silver' | 'Technical Partner';
export interface Sponsor { name: string; tier: SponsorTier; logo?: Img; url?: string }
