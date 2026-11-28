/* Parts shown by the build breakdown: the CAD callouts plus the avionics revealed when the lid lifts.
   Used at build time (parts index, hotspots) and passed to the client as JSON for the 3D labels. */
import { drone } from '@/content/seed/drone';

export interface PartItem { id: string; title: string; text: string; dim?: string; avx?: boolean }
export interface Callout { id: string; x: number; y: number; title: string; text: string }

const DIMS: Record<string, string> = { prop: '10 × 4.5 in', arm: 'Ø 12 / 10 mm tube' };
const AVIONICS: PartItem[] = [
  { id: 'fc', title: 'Flight controller', text: 'Pixhawk 6C Mini, ArduPilot', avx: true },
  { id: 'esc', title: '4-in-1 ESC', text: 'BotDrive, 50 A per channel', avx: true },
  { id: 'rx', title: 'Receivers', text: 'DBR4 (Pilot A) and RP1 V2 (Pilot B)', avx: true },
  { id: 'batt', title: 'Battery', text: '4S 2200 mAh LiPo, 14.8 V', avx: true },
];

export const callouts: Callout[] = drone.callouts;
export const partItems: PartItem[] = drone.callouts
  .map((c): PartItem => ({ id: c.id, title: c.title, text: c.text, dim: DIMS[c.id] }))
  .concat(AVIONICS);

/** Opacity of label i at scroll progress p: labels fade in one after another once the airframe has exploded. */
export const labelAlpha = (p: number, i: number) => Math.min(1, Math.max(0, (p - (0.6 + i * 0.022)) / 0.08));
