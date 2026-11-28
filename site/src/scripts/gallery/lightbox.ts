/* Gallery lightbox: a DOM dialog with a shared-element (FLIP) transition from the source rectangle,
   prev/next, swipe, ←/→/Esc, zoom (click, double-tap or pinch to 2×), caption and credit, video items,
   a focus trap and focus return. Ported from prototypes/a-mission-control/js/gallery.js. */
import { ORB } from '@/scripts/runtime';
import type { GItem } from './types';

const EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)';
const EASE_INOUT = 'cubic-bezier(.65, 0, .35, 1)';
/* resolve when an animation ends, with a timeout so hidden tabs (no frames) never hang the UI */
const settle = (a: Animation) => {
  const d = Number(a.effect?.getTiming().duration) || 0;
  return Promise.race([a.finished.then(() => undefined, () => undefined), new Promise<void>((r) => setTimeout(r, d + 120))]);
};
const pad = (n: number) => String(n).padStart(2, '0');

function youTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export interface LightboxOpts {
  items: GItem[];
  albumTitle: Record<string, string>;
  /** rectangle to animate back to when closing (null = fade) */
  sourceRect: (idx: number) => DOMRect | null;
  /** element to focus after closing, given the item now shown */
  returnFocus: (idx: number, opener: HTMLElement | null) => HTMLElement | null;
  onOpen?: () => void;
  onClose?: () => void;
}

export function createLightbox(opts: LightboxOpts) {
  const { items, albumTitle } = opts;
  const lb = document.querySelector<HTMLElement>('[data-lb]')!;
  document.body.append(lb); // outside <main>, so the page behind can be made inert
  const $ = <T extends HTMLElement>(s: string) => lb.querySelector<T>(s)!;
  const backdrop = $('[data-lb-backdrop]'), stage = $('[data-lb-stage]'), frame = $('[data-lb-frame]');
  const img = $<HTMLImageElement>('[data-lb-img]'), media = $('[data-lb-media]'), vid = $('[data-lb-vid]');
  const cap = $('[data-lb-cap]'), credit = $('[data-lb-credit]'), count = $('[data-lb-count]'), album = $('[data-lb-album]');
  const btnClose = $<HTMLButtonElement>('[data-lb-close]'), btnPrev = $<HTMLButtonElement>('[data-lb-prev]');
  const btnNext = $<HTMLButtonElement>('[data-lb-next]'), btnZoom = $<HTMLButtonElement>('[data-lb-zoom]');

  let cur = -1, list: number[] = [], opener: HTMLElement | null = null, isOpen = false;
  const z = { s: 1, tx: 0, ty: 0 };
  const inertEls = () => Array.from(document.querySelectorAll<HTMLElement>('body > header, body > main, body > footer'));

  function fit() {
    const it = items[cur]; if (!it) return;
    const cs = getComputedStyle(stage);
    const aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ah = stage.clientHeight - 8;
    const k = Math.min(aw / it.w, ah / it.h);
    frame.style.width = Math.round(it.w * k) + 'px';
    frame.style.height = Math.round(it.h * k) + 'px';
  }
  function applyZoom() {
    const w = frame.clientWidth, h = frame.clientHeight;
    const mx = ((z.s - 1) * w) / 2, my = ((z.s - 1) * h) / 2;
    z.tx = Math.max(-mx, Math.min(mx, z.tx)); z.ty = Math.max(-my, Math.min(my, z.ty));
    img.style.transform = z.s === 1 ? '' : `translate(${z.tx}px, ${z.ty}px) scale(${z.s})`;
    img.classList.toggle('is-zoomed', z.s > 1);
    btnZoom.setAttribute('aria-pressed', String(z.s > 1));
    btnZoom.textContent = z.s > 1 ? 'Reset zoom' : 'Zoom 2×';
  }
  function resetZoom() { z.s = 1; z.tx = 0; z.ty = 0; applyZoom(); }
  function zoomAt(cx: number, cy: number) {
    if (z.s > 1) { resetZoom(); return; }
    const r = frame.getBoundingClientRect();
    z.s = 2; z.tx = -(cx - (r.left + r.width / 2)); z.ty = -(cy - (r.top + r.height / 2)); applyZoom();
  }

  function clearMedia() { media.replaceChildren(); media.hidden = true; }
  function show(i: number) {
    cur = i;
    const it = items[i];
    resetZoom(); clearMedia();
    const playable = it.type === 'video' && !!it.videoUrl;
    img.hidden = playable;
    btnZoom.hidden = playable;
    if (playable) {
      const yt = youTubeId(it.videoUrl!);
      if (yt) {
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`;
        f.title = it.caption || 'Video';
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        media.append(f);
      } else {
        const v = document.createElement('video');
        v.src = it.videoUrl!; v.controls = true; v.playsInline = true; v.preload = 'metadata'; v.poster = it.thumb;
        if (!ORB.rm) v.autoplay = true;
        v.setAttribute('aria-label', it.caption || 'Video');
        media.append(v);
      }
      media.hidden = false;
    } else {
      img.src = it.thumb;
      img.alt = it.alt || it.caption;
      if (it.full !== it.thumb) {
        const full = new Image();
        full.onload = () => { if (cur === i) img.src = full.src; };
        full.src = it.full;
      }
    }
    vid.hidden = !(it.type === 'video' && !it.videoUrl);
    cap.textContent = it.caption;
    credit.textContent = it.credit;
    const pos = list.indexOf(i);
    count.textContent = `${pad(pos + 1)} / ${pad(list.length)}`;
    album.textContent = albumTitle[it.album] ?? '';
    const many = list.length > 1;
    btnPrev.hidden = !many; btnNext.hidden = !many;
    fit();
    // warm the neighbours
    if (many) [list[(pos + 1) % list.length], list[(pos - 1 + list.length) % list.length]].forEach((k) => { const p = new Image(); p.src = items[k].thumb; });
  }
  function step(d: number) {
    if (list.length < 2) return;
    const pos = list.indexOf(cur);
    const next = list[(pos + d + list.length) % list.length];
    if (ORB.rm) { show(next); return; }
    settle(frame.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 24}px)` }], { duration: 160, easing: 'ease-in' })).then(() => {
      show(next);
      frame.animate([{ opacity: 0, transform: `translateX(${d * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE_OUT });
    });
  }
  function flipFrom(rect: DOMRect, reverse: boolean) {
    const to = frame.getBoundingClientRect();
    const sx = rect.width / to.width, sy = rect.height / to.height;
    const dx = rect.left + rect.width / 2 - (to.left + to.width / 2);
    const dy = rect.top + rect.height / 2 - (to.top + to.height / 2);
    const kf: Keyframe[] = [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }];
    return frame.animate(reverse ? kf.reverse() : kf, { duration: reverse ? 380 : 480, easing: reverse ? EASE_INOUT : EASE_OUT, fill: 'both' });
  }

  function open(i: number, rect: DOMRect | null, from: HTMLElement | null, visible: number[]) {
    opener = from ?? (document.activeElement as HTMLElement | null);
    list = visible.includes(i) ? visible : items.map((_, k) => k);
    isOpen = true;
    lb.hidden = false;
    document.documentElement.classList.add('lb-open');
    ORB.lenis?.stop();
    inertEls().forEach((e) => { e.inert = true; });
    opts.onOpen?.();
    show(i);
    if (rect && !ORB.rm) {
      lb.classList.add('is-anim');
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'linear' });
      const a = flipFrom(rect, false);
      settle(a).then(() => { a.cancel(); lb.classList.remove('is-anim'); });
    } else {
      lb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    }
    btnClose.focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    const finish = () => {
      lb.hidden = true;
      clearMedia();
      frame.getAnimations().forEach((a) => a.cancel());
      document.documentElement.classList.remove('lb-open');
      inertEls().forEach((e) => { e.inert = false; });
      ORB.lenis?.start();
      opts.onClose?.();
      const target = opts.returnFocus(cur, opener);
      target?.focus({ preventScroll: true });
    };
    clearMedia();
    const rect = ORB.rm ? null : opts.sourceRect(cur);
    if (rect) {
      resetZoom();
      lb.classList.add('is-anim');
      backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'both' });
      settle(flipFrom(rect, true)).then(() => { backdrop.getAnimations().forEach((a) => a.cancel()); lb.classList.remove('is-anim'); finish(); });
    } else {
      settle(lb.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 })).then(finish);
    }
  }

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', () => step(-1));
  btnNext.addEventListener('click', () => step(1));
  btnZoom.addEventListener('click', () => { if (z.s > 1) resetZoom(); else { z.s = 2; z.tx = 0; z.ty = 0; applyZoom(); } });
  backdrop.addEventListener('click', close);
  window.addEventListener('resize', () => { if (isOpen) { fit(); applyZoom(); } });

  const focusables = () => Array.from(lb.querySelectorAll<HTMLElement>('button, [href], iframe, video[controls], [tabindex]:not([tabindex="-1"])'))
    .filter((e) => !e.hidden && !e.closest('[hidden]') && e.offsetParent !== null);
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft' && !(e.target as Element).closest('video')) { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight' && !(e.target as Element).closest('video')) { e.preventDefault(); step(1); }
    else if (e.key === 'Tab') {
      const f = focusables();
      if (!f.length) return;
      const k = f.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  /* pointer: swipe, click/double-tap zoom, pinch, pan */
  const ptrs = new Map<number, { x: number; y: number }>();
  let start: { x: number; y: number; tx: number; ty: number; moved: boolean; t: EventTarget | null } | null = null;
  let pinch: { d: number; s: number } | null = null, lastTap = 0;
  stage.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button, iframe, video')) return;
    stage.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: z.s };
      start = null;
    } else start = { x: e.clientX, y: e.clientY, tx: z.tx, ty: z.ty, moved: false, t: e.target };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      z.s = Math.max(1, Math.min(3, (pinch.s * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d));
      applyZoom();
      return;
    }
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) start.moved = true;
    if (z.s > 1) { z.tx = start.tx + dx; z.ty = start.ty + dy; applyZoom(); }
    else if (start.moved && !ORB.rm) frame.style.transform = `translateX(${dx * 0.4}px)`;
  });
  const end = (e: PointerEvent) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) pinch = null; return; }
    if (!start) return;
    const dx = e.clientX - start.x;
    frame.style.transform = '';
    if (start.moved) {
      if (z.s === 1 && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    } else if (start.t === img && !img.hidden) {
      if (e.pointerType === 'mouse') zoomAt(e.clientX, e.clientY);
      else {
        const now = Date.now();
        if (now - lastTap < 300) { zoomAt(e.clientX, e.clientY); lastTap = 0; } else lastTap = now;
      }
    } else if (e.pointerType === 'mouse' && z.s === 1 && e.target === stage) close();
    start = null;
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  return { open, close, isOpen: () => isOpen };
}
