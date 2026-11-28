/* Gallery page: album chips, Survey Field (WebGL) / DOM grid, FLIP lightbox */
const MC = window.MC;
const esc = MC.esc;
const G = window.COSMOS_GALLERY;
const BASE = '../shared/assets/gallery/';
const items = G.items;
const albumTitle = Object.fromEntries(G.albums.map((a) => [a.slug, a.title]));
const EASE = MC.MOTION.css.out;
/* resolve when an animation ends, with a timeout so hidden tabs (no frames) never hang the UI */
const settle = (anim) => Promise.race([anim.finished.catch(() => {}), new Promise((r) => setTimeout(r, (anim.effect.getTiming().duration || 0) + 120))]);

const live = document.getElementById('g-live');
const fieldEl = document.querySelector('.field');
const gridWrap = document.querySelector('.grid-view');
const gridEl = document.querySelector('.photo-grid');
const vtBtns = [...document.querySelectorAll('.vt-btn')];
const fieldCount = document.querySelector('.fh-count');

let filter = 'all';
let mode = null;
let field = null;
let fieldLoading = null;
let userChoseField = false;
const richOK = MC.canRich();

/* ---------- Chips ---------- */
const chipsEl = document.querySelector('.chips');
const counts = items.reduce((m, it) => { m[it.album] = (m[it.album] || 0) + 1; return m; }, {});
chipsEl.innerHTML = [`<button type="button" class="chip" data-album="all" aria-pressed="true">All <span class="n">${items.length}</span></button>`]
  .concat(G.albums.map((a) => `<button type="button" class="chip" data-album="${a.slug}" aria-pressed="false">${esc(a.title)} <span class="n">${counts[a.slug] || 0}</span></button>`)).join('');
const chips = [...chipsEl.children];
chips.forEach((c) => c.addEventListener('click', () => setFilter(c.dataset.album, true)));

const matches = (it) => filter === 'all' || it.album === filter;
const visibleIdx = () => items.map((it, i) => (matches(it) ? i : -1)).filter((i) => i >= 0);

function setFilter(slug, announce) {
  if (!albumTitle[slug] && slug !== 'all') slug = 'all';
  filter = slug;
  chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.album === slug)));
  const n = visibleIdx().length;
  fieldCount.textContent = `${String(n).padStart(2, '0')} FRAMES`;
  // grid: fade others out, then remove from layout
  gridItems.forEach((li, i) => {
    const on = matches(items[i]);
    if (on) {
      li.hidden = false;
      requestAnimationFrame(() => li.classList.remove('is-out'));
    } else {
      li.classList.add('is-out');
      setTimeout(() => { if (!matches(items[i])) li.hidden = true; }, MC.reduced ? 0 : 240);
    }
  });
  if (field) field.setFilter(slug);
  if (announce) live.textContent = `${slug === 'all' ? 'All albums' : albumTitle[slug]}: ${n} photos.`;
  try { history.replaceState(null, '', slug === 'all' ? location.pathname + location.search : `#album=${slug}`); } catch (e) { /* file:// etc. */ }
}

/* ---------- DOM grid ---------- */
gridEl.innerHTML = items.map((it, i) => `
  <li data-album="${it.album}">
    <button type="button" class="ph" data-i="${i}" aria-label="Open ${it.type === 'video' ? 'video placeholder' : 'photo'}: ${esc(it.caption)}">
      <span class="ph-img" style="background-image:url('${it.lqip}')">
        <img src="${BASE + it.src800}" alt="${esc(it.caption)}" width="${it.w}" height="${it.h}" loading="lazy" decoding="async">
        ${it.type === 'video' ? '<span class="badge-play" aria-hidden="true"></span><span class="badge-vid" aria-hidden="true">VIDEO</span>' : ''}
      </span>
      <span class="ph-meta"><span>${esc(it.caption)}</span><span class="id" aria-hidden="true">${String(i + 1).padStart(3, '0')}</span></span>
    </button>
  </li>`).join('');
const gridItems = [...gridEl.children];
gridEl.querySelectorAll('img').forEach((img) => {
  const done = () => img.classList.add('is-loaded');
  if (img.complete && img.naturalWidth) done(); else img.addEventListener('load', done, { once: true });
});
gridEl.addEventListener('click', (e) => {
  const b = e.target.closest('.ph'); if (!b) return;
  const img = b.querySelector('img');
  lightbox.open(+b.dataset.i, img.getBoundingClientRect(), b);
});

/* ---------- View mode ---------- */
function setMode(m, why) {
  if (m === 'field' && !richOK) m = 'grid';
  if (m === mode) return;
  mode = m;
  vtBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === m)));
  fieldEl.hidden = m !== 'field';
  gridWrap.hidden = m !== 'grid';
  if (m === 'field') {
    loadField().then((f) => f && f.setActive(true));
  } else if (field) field.setActive(false);
  if (why) live.textContent = why;
}
function loadField() {
  if (field) return Promise.resolve(field);
  if (!fieldLoading) {
    fieldLoading = import('./field.js').then((mod) => {
      field = mod.initField({
        el: fieldEl, items, base: BASE,
        onOpen: (i, rect) => lightbox.open(i, rect, fieldEl.querySelector('.field-focus')),
      });
      field.setFilter(filter);
      return field;
    }).catch((err) => {
      console.warn('Survey field unavailable, using grid.', err);
      setMode('grid', 'Grid view.');
      vtBtns[0].setAttribute('aria-disabled', 'true');
      return null;
    });
  }
  return fieldLoading;
}
vtBtns.forEach((b) => b.addEventListener('click', () => {
  if (b.getAttribute('aria-disabled') === 'true') { live.textContent = 'Survey field is off with reduced motion or without WebGL. Grid view is shown.'; return; }
  if (b.dataset.view === 'field') userChoseField = true;
  setMode(b.dataset.view, b.dataset.view === 'field' ? 'Survey field view.' : 'Grid view.');
}));
if (!richOK) {
  vtBtns[0].setAttribute('aria-disabled', 'true');
  vtBtns[0].title = MC.reduced ? 'Off with reduced motion' : 'Needs WebGL';
}

/* Keyboard users get the grid by default when they tab into the gallery */
let viaKeyboard = false;
let restoringFocus = false;
document.addEventListener('keydown', (e) => { if (e.key === 'Tab') viaKeyboard = true; }, true);
document.addEventListener('pointerdown', () => { viaKeyboard = false; }, true);
[chipsEl, document.querySelector('.view-toggle'), document.querySelector('.g-stage')].forEach((el) => {
  el.addEventListener('focusin', (e) => {
    if (restoringFocus || !viaKeyboard || mode !== 'field' || userChoseField) return;
    setMode('grid', 'Grid view selected for keyboard navigation. Survey field is available from the view switch.');
    if (fieldEl.contains(e.target)) { const b = gridEl.querySelector('li:not([hidden]) .ph'); if (b) b.focus(); }
  });
});

/* ---------- Lightbox ---------- */
const lightbox = (() => {
  const lb = document.querySelector('.lightbox');
  const backdrop = lb.querySelector('.lb-backdrop');
  const stage = lb.querySelector('.lb-stage');
  const frame = lb.querySelector('.lb-frame');
  const img = lb.querySelector('.lb-img');
  const vid = lb.querySelector('.lb-video');
  const cap = lb.querySelector('.lb-cap');
  const credit = lb.querySelector('.lb-credit');
  const count = lb.querySelector('.lb-count');
  const album = lb.querySelector('.lb-album');
  const btnClose = lb.querySelector('.lb-close');
  const btnPrev = lb.querySelector('.lb-prev');
  const btnNext = lb.querySelector('.lb-next');
  const btnZoom = lb.querySelector('.lb-zoom');
  let cur = -1, opener = null, list = [];
  const z = { s: 1, tx: 0, ty: 0 };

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
    const mx = (z.s - 1) * w / 2, my = (z.s - 1) * h / 2;
    z.tx = Math.max(-mx, Math.min(mx, z.tx)); z.ty = Math.max(-my, Math.min(my, z.ty));
    img.style.transform = z.s === 1 ? '' : `translate(${z.tx}px, ${z.ty}px) scale(${z.s})`;
    img.classList.toggle('is-zoomed', z.s > 1);
    btnZoom.setAttribute('aria-pressed', String(z.s > 1));
    btnZoom.textContent = z.s > 1 ? 'Reset zoom' : 'Zoom 2×';
  }
  function resetZoom() { z.s = 1; z.tx = 0; z.ty = 0; applyZoom(); }
  function zoomAt(cx, cy) {
    if (z.s > 1) { resetZoom(); return; }
    const r = frame.getBoundingClientRect();
    const px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
    z.s = 2; z.tx = -px; z.ty = -py; applyZoom();
  }

  function show(i) {
    cur = i;
    const it = items[i];
    resetZoom();
    img.src = BASE + it.src800;
    img.alt = it.caption;
    const full = new Image();
    full.onload = () => { if (cur === i) img.src = full.src; };
    full.src = BASE + it.src;
    vid.hidden = it.type !== 'video';
    cap.textContent = it.caption + (it.type === 'video' && !/placeholder/i.test(it.caption) ? ' (video placeholder)' : '');
    credit.textContent = it.credit;
    const pos = list.indexOf(i);
    count.textContent = `${String(pos + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    album.textContent = albumTitle[it.album];
    fit();
  }
  function step(d) {
    if (!list.length) return;
    const pos = list.indexOf(cur);
    const next = list[(pos + d + list.length) % list.length];
    if (MC.reduced) { show(next); return; }
    settle(frame.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 24}px)` }], { duration: 160, easing: 'ease-in' })).then(() => {
      show(next);
      frame.animate([{ opacity: 0, transform: `translateX(${d * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE });
    });
  }
  function sourceRect(i) {
    if (mode === 'field' && field) return field.getRect(i);
    const li = gridItems[i];
    if (!li || li.hidden) return null;
    const r = li.querySelector('img').getBoundingClientRect();
    return (r.bottom < 0 || r.top > innerHeight) ? null : r;
  }
  function flipFrom(rect, reverse) {
    const to = frame.getBoundingClientRect();
    const sx = rect.width / to.width, sy = rect.height / to.height;
    const dx = rect.left + rect.width / 2 - (to.left + to.width / 2);
    const dy = rect.top + rect.height / 2 - (to.top + to.height / 2);
    const kf = [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }];
    return frame.animate(reverse ? kf.reverse() : kf, { duration: reverse ? 380 : 480, easing: reverse ? MC.MOTION.css.inOut : EASE, fill: 'both' });
  }

  function open(i, rect, from) {
    opener = from || document.activeElement;
    list = visibleIdx();
    if (!list.includes(i)) list = items.map((_, k) => k);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    if (MC.lenis) MC.lenis.stop();
    if (field) field.setActive(false);
    show(i);
    if (rect && !MC.reduced) {
      lb.classList.add('is-anim');
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'linear' });
      const a = flipFrom(rect, false);
      settle(a).then(() => { a.cancel(); lb.classList.remove('is-anim'); });
    } else {
      lb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MC.reduced ? 200 : 300 });
    }
    btnClose.focus({ preventScroll: true });
  }
  function close() {
    if (lb.hidden) return;
    const finish = () => {
      lb.hidden = true;
      frame.getAnimations().forEach((a) => a.cancel());
      document.body.style.overflow = '';
      if (MC.lenis) MC.lenis.start();
      if (field && mode === 'field') field.setActive(true);
      // return focus to the thumbnail of the photo now shown (grid) or to the opener
      const target = (mode === 'grid' && gridItems[cur]) ? gridItems[cur].querySelector('.ph') : opener;
      restoringFocus = true;
      if (target && target.focus) target.focus({ preventScroll: mode === 'field' });
      restoringFocus = false;
    };
    const rect = MC.reduced ? null : sourceRect(cur);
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
  window.addEventListener('resize', () => { if (!lb.hidden) { fit(); applyZoom(); } });

  lb.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'Tab') {
      const f = [btnClose, btnPrev, btnNext, btnZoom];
      const k = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  /* pointer: swipe, click/double-tap zoom, pinch, pan */
  const ptrs = new Map();
  let start = null, pinch = null, lastTap = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    stage.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: z.s };
      start = null;
    } else {
      start = { x: e.clientX, y: e.clientY, tx: z.tx, ty: z.ty, moved: false, t: e.target };
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      z.s = Math.max(1, Math.min(3, pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
      applyZoom();
      return;
    }
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) start.moved = true;
    if (z.s > 1) { z.tx = start.tx + dx; z.ty = start.ty + dy; applyZoom(); }
    else if (start.moved && !MC.reduced) frame.style.transform = `translateX(${dx * 0.4}px)`;
  });
  const end = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) pinch = null; return; }
    if (!start) return;
    const dx = e.clientX - start.x;
    frame.style.transform = '';
    if (start.moved) {
      if (z.s === 1 && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    } else if (start.t === img) {
      if (e.pointerType === 'mouse') zoomAt(e.clientX, e.clientY);
      else {
        const now = Date.now();
        if (now - lastTap < 300) { zoomAt(e.clientX, e.clientY); lastTap = 0; } else lastTap = now;
      }
    } else if (e.pointerType === 'mouse' && z.s === 1 && e.target === stage) {
      close();
    }
    start = null;
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  return { open, close };
})();

/* ---------- Init ---------- */
const m = location.hash.match(/album=([\w-]+)/);
setFilter(m ? m[1] : 'all', false);
setMode(richOK ? 'field' : 'grid');
