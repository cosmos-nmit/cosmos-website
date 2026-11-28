/* Build-timeline scrubber: roving-tabindex dots (arrow keys / Home / End), hover + focus preview,
   click to filter by build week, and a Timeline / List view toggle. */
import { ORB, gsap, ScrollTrigger, DUR } from '@/scripts/runtime';

export interface ScrubPost {
  slug: string;
  title: string;
  excerpt: string;
  week: number | null;
  stamp: string;
  tags: string[];
  cover: string;
  phase: string;
}
export interface Scrubber { update(activeWeek: string, visible: Set<string>): void }

const esc = ORB.esc;

export function initScrubber(data: ScrubPost[], onPick: (week: string) => void): Scrubber {
  const root = document.querySelector<HTMLElement>('[data-scrub]');
  if (!root) return { update() {} };
  const stage = root.querySelector<HTMLElement>('[data-scrub-stage]')!;
  const scroller = root.querySelector<HTMLElement>('[data-scrub-scroller]')!;
  const preview = root.querySelector<HTMLElement>('[data-scrub-preview]')!;
  const viewBtn = root.querySelector<HTMLButtonElement>('[data-scrub-view]')!;
  const dots = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-dot]'));
  const bySlug = new Map(data.map((d) => [d.slug, d]));

  root.classList.add('is-enhanced');

  /* ----- Timeline / List toggle ----- */
  viewBtn.hidden = false;
  viewBtn.addEventListener('click', () => {
    const list = viewBtn.getAttribute('aria-pressed') !== 'true';
    viewBtn.setAttribute('aria-pressed', String(list));
    root.classList.toggle('is-list', list);
    hide();
  });

  /* ----- roving tabindex ----- */
  let current = Math.max(0, dots.findIndex((d) => d.tabIndex === 0));
  const focusDot = (i: number) => {
    if (!dots.length) return;
    current = (i + dots.length) % dots.length;
    dots.forEach((d, j) => (d.tabIndex = j === current ? 0 : -1));
    dots[current].focus();
  };
  dots.forEach((d, i) => {
    d.addEventListener('keydown', (e) => {
      const k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); focusDot(i + 1); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); focusDot(i - 1); }
      else if (k === 'Home') { e.preventDefault(); focusDot(0); }
      else if (k === 'End') { e.preventDefault(); focusDot(dots.length - 1); }
      else if (k === 'Escape') hide();
    });
    d.addEventListener('focus', () => { current = i; dots.forEach((x, j) => (x.tabIndex = j === i ? 0 : -1)); show(d); });
    d.addEventListener('blur', () => hide());
    d.addEventListener('mouseenter', () => show(d));
    d.addEventListener('mouseleave', () => { if (document.activeElement !== d) hide(); });
    d.addEventListener('click', () => { onPick(d.dataset.week ?? 'off'); show(d); });
  });
  scroller.addEventListener('scroll', () => hide(), { passive: true });

  /* narrow screens: the track scrolls sideways, so start with NOW in view */
  const nowMark = root.querySelector<HTMLElement>('.ml-scrub__nowmark');
  if (nowMark && scroller.scrollWidth > scroller.clientWidth) {
    scroller.scrollLeft = nowMark.offsetLeft - scroller.clientWidth / 2;
  }
  const hint = root.querySelector<HTMLElement>('.ml-scrub__hint');
  if (hint && matchMedia('(pointer: coarse)').matches) hint.textContent = 'Tap a dot to show that week. Swipe the timeline for more weeks.';

  /* ----- preview ----- */
  let hideT = 0;
  function show(dot: HTMLButtonElement) {
    const p = bySlug.get(dot.dataset.slug ?? '');
    if (!p) return;
    clearTimeout(hideT);
    const pressed = dot.getAttribute('aria-pressed') === 'true';
    const wk = p.week ? `week ${p.week}` : 'off-timeline posts';
    preview.innerHTML = `
      <img src="${esc(p.cover)}" alt="" width="96" height="64" decoding="async">
      <div>
        <p class="ml-pv__stamp mono">${esc(p.stamp)}</p>
        <p class="ml-pv__title">${esc(p.title)}</p>
        ${p.phase ? `<p class="ml-pv__phase mono">Phase · ${esc(p.phase)}</p>` : ''}
        <p class="ml-pv__hint mono">${pressed ? `Click to show all weeks` : `Click to show ${esc(wk)}`}</p>
      </div>`;
    preview.hidden = false;
    const s = stage.getBoundingClientRect();
    const r = dot.getBoundingClientRect();
    const w = preview.offsetWidth;
    const cx = r.left + r.width / 2 - s.left;
    const left = Math.min(Math.max(0, cx - w / 2), s.width - w);
    preview.style.left = `${left}px`;
    preview.style.bottom = `${s.bottom - r.top + 10}px`;
    preview.style.setProperty('--ax', `${Math.min(Math.max(14, cx - left), w - 14)}px`);
    preview.classList.add('is-on');
  }
  function hide() {
    clearTimeout(hideT);
    hideT = window.setTimeout(() => { preview.classList.remove('is-on'); preview.hidden = true; }, 80);
  }

  /* ----- entrance: the elapsed line draws to NOW, then the dots land (explains "where we are") ----- */
  const elapsed = root.querySelector<HTMLElement>('.ml-scrub__elapsed');
  if (!ORB.rm && elapsed) {
    gsap.set(elapsed, { scaleX: 0 });
    gsap.set(dots, { scale: 0 });
    ScrollTrigger.create({
      trigger: root,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(elapsed, { scaleX: 1, duration: DUR.draw, ease: 'power2.inOut' });
        gsap.to(dots, { scale: 1, duration: 0.5, ease: 'back.out(2)', stagger: 0.06, delay: 0.5, clearProps: 'transform' });
      },
    });
  }

  return {
    update(activeWeek, visible) {
      dots.forEach((d) => {
        d.setAttribute('aria-pressed', String(!!activeWeek && d.dataset.week === activeWeek));
        d.classList.toggle('is-dim', !visible.has(d.dataset.slug ?? ''));
      });
      root.classList.toggle('has-week', !!activeWeek);
    },
  };
}
