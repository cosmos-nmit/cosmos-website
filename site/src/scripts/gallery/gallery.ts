/* Gallery controller: album chips (fade filter + ?album= deep link), Survey Field / grid view switch,
   keyboard hand-off to the grid, and the lightbox. Ported from prototypes/a-mission-control/js/gallery.js. */
import { ORB } from '@/scripts/runtime';
import { createLightbox } from './lightbox';
import type { GData, FieldApi } from './types';

const dataEl = document.getElementById('gallery-data');
if (dataEl) init(JSON.parse(dataEl.textContent || '{}') as GData);

function init(data: GData) {
  const { items } = data;
  const albumTitle = Object.fromEntries(data.albums.map((a) => [a.slug, a.title]));
  const live = document.querySelector<HTMLElement>('[data-g-live]')!;
  const fieldEl = document.querySelector<HTMLElement>('[data-field]')!;
  const gridWrap = document.querySelector<HTMLElement>('[data-grid-view]')!;
  const gridItems = Array.from(gridWrap.querySelectorAll<HTMLLIElement>('.gv__item'));
  const chipsEl = document.querySelector<HTMLElement>('[data-chips]')!;
  const chips = Array.from(chipsEl.querySelectorAll<HTMLButtonElement>('.chip'));
  const viewsEl = document.querySelector<HTMLElement>('[data-views]')!;
  const vtBtns = Array.from(viewsEl.querySelectorAll<HTMLButtonElement>('button'));
  const fieldBtn = vtBtns.find((b) => b.dataset.view === 'field')!;
  const totalEl = document.querySelector<HTMLElement>('[data-g-total]');
  const fhCount = fieldEl.querySelector<HTMLElement>('[data-fh-count]');
  const richOK = ORB.canRich();
  const pad = (n: number) => String(n).padStart(2, '0');

  let filter = 'all';
  let mode: 'field' | 'grid' | null = null;
  let field: FieldApi | null = null;
  let fieldLoading: Promise<FieldApi | null> | null = null;
  let userChoseField = false;

  /* ---------- grid: blur-up ---------- */
  gridWrap.querySelectorAll<HTMLImageElement>('.tile img').forEach((img) => {
    const done = () => img.classList.add('ld');
    if (img.complete && img.naturalWidth) done(); else img.addEventListener('load', done, { once: true });
  });

  /* ---------- filter ---------- */
  const matches = (i: number) => filter === 'all' || items[i].album === filter;
  const visibleIdx = () => items.map((_, i) => (matches(i) ? i : -1)).filter((i) => i >= 0);

  function syncUrl() {
    try {
      const url = new URL(location.href);
      if (data.base === '/gallery') {
        if (filter === 'all') url.searchParams.delete('album'); else url.searchParams.set('album', filter);
      } else {
        url.pathname = filter === 'all' ? '/gallery' : `/gallery/${filter}`;
        url.searchParams.delete('album');
      }
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch { /* ignore */ }
  }
  function setFilter(slug: string, announce: boolean) {
    if (slug !== 'all' && !albumTitle[slug]) slug = 'all';
    filter = slug;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.album === slug)));
    const n = visibleIdx().length;
    if (totalEl) totalEl.textContent = pad(n);
    if (fhCount) fhCount.textContent = `${pad(n)} frames`;
    gridItems.forEach((li, i) => {
      if (matches(i)) {
        if (li.hidden) { li.classList.add('is-out'); li.hidden = false; }
        requestAnimationFrame(() => requestAnimationFrame(() => li.classList.remove('is-out')));
      } else if (!li.hidden) {
        li.classList.add('is-out');
        setTimeout(() => { if (!matches(i)) li.hidden = true; }, ORB.rm ? 0 : 220);
      }
    });
    field?.setFilter(slug);
    if (announce) {
      live.textContent = `${slug === 'all' ? 'All albums' : albumTitle[slug]}: ${n} photos.`;
      syncUrl();
    }
  }
  chips.forEach((c) => c.addEventListener('click', () => setFilter(c.dataset.album || 'all', true)));

  /* ---------- lightbox ---------- */
  const tileOf = (i: number) => gridItems[i]?.querySelector<HTMLButtonElement>('.tile') ?? null;
  const lightbox = createLightbox({
    items, albumTitle,
    sourceRect(i) {
      if (mode === 'field' && field) return field.getRect(i);
      const li = gridItems[i];
      if (!li || li.hidden) return null;
      const r = li.querySelector('img')!.getBoundingClientRect();
      return r.bottom < 0 || r.top > innerHeight ? null : r;
    },
    returnFocus(i, opener) {
      restoringFocus = true;
      setTimeout(() => { restoringFocus = false; }, 0);
      return mode === 'grid' ? tileOf(i) ?? opener : opener;
    },
    onOpen: () => field?.setActive(false),
    onClose: () => { if (field && mode === 'field') field.setActive(true); },
  });
  gridWrap.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.tile');
    if (!b) return;
    lightbox.open(Number(b.dataset.i), b.querySelector('img')!.getBoundingClientRect(), b, visibleIdx());
  });

  /* ---------- view mode ---------- */
  function setMode(m: 'field' | 'grid', why?: string) {
    if (m === 'field' && !richOK) m = 'grid';
    if (m === mode) return;
    mode = m;
    vtBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === m)));
    fieldEl.hidden = m !== 'field';
    gridWrap.hidden = m !== 'grid';
    if (m === 'field') loadField().then((f) => f?.setActive(true));
    else field?.setActive(false);
    if (why) live.textContent = why;
  }
  function loadField(): Promise<FieldApi | null> {
    if (field) return Promise.resolve(field);
    if (!fieldLoading) {
      fieldLoading = import('./field').then((mod) => {
        field = mod.initField({
          el: fieldEl, items,
          onOpen: (i, rect) => lightbox.open(i, rect, fieldEl.querySelector<HTMLElement>('.field__focus'), visibleIdx()),
        });
        field.setFilter(filter, true);
        return field;
      }).catch((err) => {
        console.warn('Survey field unavailable, showing the grid.', err);
        fieldBtn.setAttribute('aria-disabled', 'true');
        setMode('grid', 'Grid view.');
        return null;
      });
    }
    return fieldLoading;
  }
  viewsEl.hidden = false;
  if (!richOK) {
    fieldBtn.setAttribute('aria-disabled', 'true');
    fieldBtn.title = ORB.rm ? 'Off with reduced motion' : ORB.lowPower ? 'Off in low-power mode' : 'Needs WebGL';
  }
  vtBtns.forEach((b) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-disabled') === 'true') {
      live.textContent = `The survey field is off ${ORB.rm ? 'with reduced motion' : ORB.lowPower ? 'in low-power mode' : 'without WebGL'}. Grid view is shown.`;
      return;
    }
    const v = b.dataset.view === 'field' ? 'field' : 'grid';
    if (v === 'field') userChoseField = true;
    setMode(v, v === 'field' ? 'Survey field view.' : 'Grid view.');
  }));

  /* Keyboard users get the grid when they tab into the gallery (unless they picked the field). */
  let viaKeyboard = false, restoringFocus = false;
  document.addEventListener('keydown', (e) => { if (e.key === 'Tab') viaKeyboard = true; }, true);
  document.addEventListener('pointerdown', () => { viaKeyboard = false; }, true);
  [chipsEl, viewsEl, fieldEl].forEach((el) => el.addEventListener('focusin', (e) => {
    if (restoringFocus || !viaKeyboard || mode !== 'field' || userChoseField) return;
    if (viewsEl.contains(e.target as Node)) return; // let them reach the switch itself
    setMode('grid', 'Grid view selected for keyboard navigation. The survey field is available from the view switch.');
    if (fieldEl.contains(e.target as Node)) gridWrap.querySelector<HTMLElement>('.gv__item:not([hidden]) .tile')?.focus();
  }));

  /* ---------- init ---------- */
  const q = new URLSearchParams(location.search).get('album');
  setFilter(q && albumTitle[q] ? q : data.album, false);
  /* Phones open in the light grid view (fast first load); the survey field is one tap away on the
     view switch. Tablets and desktops open in the field. */
  const phone = window.matchMedia('(max-width: 767px)').matches;
  setMode(richOK && !phone ? 'field' : 'grid');
}
