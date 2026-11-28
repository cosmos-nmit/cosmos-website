/* Home hero: self-drawing orbits, the next-mission marker travelling an orbit, restrained parallax,
   and the next-mission countdown (visual only; screen readers get a static date, no live region). */
import { ORB, gsap, ScrollTrigger, DUR, EASE } from '@/scripts/runtime';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(MotionPathPlugin);
const root = document.documentElement;

/* ---------- Countdown ---------- */
const cdEl = document.querySelector<HTMLElement>('[data-countdown]');
if (cdEl) {
  const end = new Date(cdEl.dataset.countdown ?? '').getTime();
  const cell = (k: string) => cdEl.querySelector<HTMLElement>(`[data-cd="${k}"]`)!;
  const cd = { d: cell('d'), h: cell('h'), m: cell('m'), s: cell('s') };
  const pad = (n: number, w = 2) => String(Math.max(0, n)).padStart(w, '0');
  const tick = () => {
    const t = Math.max(0, end - Date.now()) / 1000;
    cd.d.textContent = pad(Math.floor(t / 86400), 3);
    cd.h.textContent = pad(Math.floor((t % 86400) / 3600));
    cd.m.textContent = pad(Math.floor((t % 3600) / 60));
    cd.s.textContent = pad(Math.floor(t % 60));
    return t;
  };
  if (!Number.isNaN(end)) {
    tick();
    const id = window.setInterval(() => { if (tick() <= 0) window.clearInterval(id); }, 1000);
  }
}

/* ---------- Orbit hero ---------- */
const hero = document.querySelector<HTMLElement>('.hero');
const marker = document.querySelector<SVGGElement>('#marker');
const path = document.querySelector<SVGPathElement>('#orbit-path');

if (hero && marker && path) {
  marker.removeAttribute('transform'); // server-rendered parking spot; GSAP takes over
  const orbitTw = gsap.to(marker, {
    duration: 28, ease: 'none', repeat: -1, paused: true,
    motionPath: { path, start: 0.62, end: 1.62 }, // the marker's dot sits at its local 0,0, in the path's space
  });

  if (ORB.rm) {
    orbitTw.progress(0.08); // static frame: marker parked on its orbit
  } else {
    const draw = hero.querySelectorAll('.orbits .o-draw');
    const fade = hero.querySelectorAll('.orbits .o-fade');
    gsap.set(draw, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set(fade, { opacity: 0 });
    root.classList.remove('orb-pre');
    let introDone = false, onScreen = true;
    const intro = gsap.timeline({ defaults: { ease: EASE.out } });
    intro.to(draw, { strokeDashoffset: 0, duration: DUR.draw, stagger: 0.1 })
      .to(fade, { opacity: 1, duration: DUR.reveal, stagger: 0.12 }, 0.6)
      .add(() => { introDone = true; if (onScreen) orbitTw.play(); }, 0.9);

    /* restrained parallax: rings drift a few degrees as the hero scrolls away */
    const sc = { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 };
    gsap.to(hero.querySelector('.orbits .p1'), { rotation: 6, svgOrigin: '0 0', ease: 'none', scrollTrigger: sc });
    gsap.to(hero.querySelector('.orbits .p2'), { rotation: -10, svgOrigin: '0 0', ease: 'none', scrollTrigger: sc });
    gsap.to(hero.querySelector('.orbits .p3'), { rotation: 14, svgOrigin: '0 0', ease: 'none', scrollTrigger: sc });
    gsap.to(hero.querySelector('.hero__fig'), { yPercent: 8, ease: 'none', scrollTrigger: sc });

    /* pause the satellite while the hero is off-screen or the tab is hidden */
    ScrollTrigger.create({
      trigger: hero, start: 'top bottom', end: 'bottom top',
      onToggle: (s) => { onScreen = s.isActive; if (introDone) { if (onScreen) orbitTw.play(); else orbitTw.pause(); } },
    });
  }
}
root.classList.remove('orb-pre');
