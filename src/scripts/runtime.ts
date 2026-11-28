/* COSMOS shared runtime: motion tokens, capability detection, theme toggle, mobile nav,
   Lenis smooth scroll synced with ScrollTrigger, and [data-reveal] / [data-count] helpers.
   Page scripts import { ORB, gsap, ScrollTrigger } from '@/scripts/runtime'. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
/* iOS Safari resizes the viewport as its toolbar shows/hides; don't re-lay out pinned scenes for that. */
ScrollTrigger.config({ ignoreMobileResize: true });

const root = document.documentElement;
const q = location.search;
const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&](rm=1|motion=reduce)/.test(q);
root.classList.add('js');
if (rm) root.classList.add('rm');

/** Motion tokens: these mirror the CSS custom properties in base.css. */
export const DUR = { micro: 0.18, ui: 0.24, reveal: 0.8, draw: 1.4 } as const;
export const EASE = { out: 'expo.out', soft: 'power3.out', inout: 'power2.inOut', none: 'none' } as const;

type NavConn = { saveData?: boolean };
const conn = ((navigator as unknown as { connection?: NavConn }).connection ?? {}) as NavConn;
const nav = navigator as Navigator & { deviceMemory?: number };
const lowPower =
  /[?&]power=low/.test(q) || !!conn.saveData ||
  (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) ||
  (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2);

let gl: boolean | null = null;
function webglOK(): boolean {
  if (gl !== null) return gl;
  if (/[?&]webgl=off/.test(q)) return (gl = false);
  try {
    const c = document.createElement('canvas');
    gl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { gl = false; }
  return gl;
}

export const ORB = {
  rm,
  lowPower,
  webglOK,
  lenis: null as Lenis | null,
  /** true when it's OK to run WebGL / heavy scroll scenes */
  canRich: () => !rm && !lowPower && webglOK(),
  dprCap: () => Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.75),
  esc: (t: unknown) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!),
  /** cb(true/false) as el enters/leaves the viewport or the tab is hidden; use it to pause rendering. */
  visibilityGate(el: Element, cb: (visible: boolean) => void) {
    let on = true, tab = !document.hidden;
    const fire = () => cb(on && tab);
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { on = en[0].isIntersecting; fire(); }, { rootMargin: '100px' }).observe(el);
    document.addEventListener('visibilitychange', () => { tab = !document.hidden; fire(); });
  },
  reveal(scope: ParentNode = document) {
    const els = Array.from(scope.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!els.length) return;
    ScrollTrigger.batch(els, {
      start: 'top 88%', once: true,
      onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: rm ? 0.5 : DUR.reveal, ease: EASE.soft, stagger: 0.08, overwrite: true }),
    });
  },
  count(el: HTMLElement) {
    const to = parseFloat(el.dataset.count ?? '0'), dec = +(el.dataset.dec ?? 0), suf = el.dataset.suf ?? '';
    const fmt = (v: number) => v.toFixed(dec) + suf;
    if (rm) { el.textContent = fmt(to); return; }
    const o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => {
      gsap.to(o, { v: to, duration: 1.2, ease: 'power2.out', onUpdate: () => { el.textContent = fmt(o.v); } });
    } });
  },
};
export { gsap, ScrollTrigger };

/* ---------- theme (light default; the choice is set before paint in BaseLayout) ---------- */
const KEY = 'cosmos-theme';
function setTheme(t: string, save: boolean) {
  root.setAttribute('data-theme', t);
  if (save) { try { localStorage.setItem(KEY, t); } catch { /* storage blocked */ } }
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
  });
}
setTheme(root.getAttribute('data-theme') || 'light', false);
document.addEventListener('click', (e) => {
  const t = e.target as Element;
  if (t.closest('[data-theme-toggle]')) {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    window.dispatchEvent(new CustomEvent('orb:theme'));
  }
});

/* ---------- mobile menu ---------- */
const menuBtn = document.querySelector<HTMLButtonElement>('.menu-btn');
const navEl = document.getElementById('nav');
if (menuBtn && navEl) {
  const close = () => { navEl.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.addEventListener('click', () => {
    const open = !navEl.classList.contains('is-open');
    navEl.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) navEl.querySelector<HTMLAnchorElement>('a')?.focus();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && navEl.classList.contains('is-open')) { close(); menuBtn.focus(); } });
  navEl.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) close(); });
}

/* ---------- motion ---------- */
gsap.defaults({ ease: EASE.soft, duration: DUR.reveal });

if (!rm) {
  const lenis = (ORB.lenis = new Lenis({ duration: 1.05, smoothWheel: true }));
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const href = a?.getAttribute('href');
    if (!a || !href || href.length < 2) return;
    const el = document.querySelector<HTMLElement>(href);
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: -72 });
    if (a.classList.contains('skip')) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
  });
}

ORB.reveal();
document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => ORB.count(el));
window.addEventListener('load', () => ScrollTrigger.refresh());
