/* Mission Log listing: channel filter, search, build-week filter, "Load more", shareable URLs.
   Progressive enhancement over the server-rendered grid in src/pages/blog/index.astro. */
import { ORB, gsap, DUR } from '@/scripts/runtime';
import { initScrubber, type ScrubPost } from './scrubber';

const PAGE = 6;
const NEW_MS = 14 * 86400000;

const root = document.querySelector<HTMLElement>('[data-ml-grid]');
if (root) init(root);

function init(grid: HTMLElement) {
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-post]')).map((el) => ({
    el,
    tags: (el.dataset.tags ?? '').split('|').filter(Boolean),
    week: el.dataset.week ?? 'off',
    text: el.dataset.search ?? '',
    featured: el.hasAttribute('data-featured'),
  }));
  const status = document.querySelector<HTMLElement>('[data-ml-status]')!;
  const more = document.querySelector<HTMLButtonElement>('[data-ml-more]')!;
  const empty = document.querySelector<HTMLElement>('[data-ml-empty]')!;
  const clearBtns = document.querySelectorAll<HTMLButtonElement>('[data-ml-clear]');
  const weekChip = document.querySelector<HTMLButtonElement>('[data-ml-week-chip]')!;
  const input = document.querySelector<HTMLInputElement>('#ml-q')!;
  const form = document.querySelector<HTMLFormElement>('[data-ml-search]')!;
  const channels = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-channel]'));
  const section = document.getElementById('transmissions');
  const data: ScrubPost[] = JSON.parse(document.querySelector('[data-ml-posts]')?.textContent || '[]');

  /* "NEW" badges were decided at build time; drop any that have aged out since. */
  document.querySelectorAll<HTMLElement>('[data-new]').forEach((b) => {
    if (Date.now() - +new Date(b.dataset.new!) >= NEW_MS) b.remove();
  });

  const params = new URLSearchParams(location.search);
  const state = {
    tag: params.get('tag') ?? '',
    q: params.get('q') ?? '',
    week: params.get('week') ?? '',
    limit: PAGE,
  };
  if (state.tag && !channels.some((c) => c.dataset.channel === state.tag)) state.tag = '';
  input.value = state.q;

  const scrub = initScrubber(data, (week) => {
    state.week = state.week === week ? '' : week;
    state.limit = PAGE;
    apply(true);
    if (state.week && section) scrollToSection(section);
  });

  type Card = (typeof cards)[number];
  /** channel + search, ignoring the build week (the scrubber dims dots with this) */
  function tagAndQuery(c: Card) {
    if (state.tag && !c.tags.includes(state.tag)) return false;
    const terms = state.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return terms.every((t) => c.text.includes(t));
  }
  const matches = (c: Card) => tagAndQuery(c) && (!state.week || c.week === state.week);

  function apply(announce = false) {
    const filtering = !!(state.tag || state.q.trim() || state.week);
    const hits = cards.filter((c) => matches(c) && (filtering || !c.featured));
    const shown = hits.slice(0, state.limit);
    const fresh: HTMLElement[] = [];
    cards.forEach((c) => {
      const on = shown.includes(c);
      if (on && c.el.hidden) fresh.push(c.el);
      c.el.hidden = !on;
      c.el.classList.remove('ml-card--more');
    });
    if (!ORB.rm && fresh.length && announce) gsap.fromTo(fresh, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, clearProps: 'all' });

    more.hidden = hits.length <= state.limit;
    empty.hidden = hits.length > 0;

    const total = filtering ? hits.length : cards.length;
    const parts: string[] = [];
    if (state.tag) parts.push(`in ${state.tag}`);
    if (state.week) parts.push(state.week === 'off' ? 'off the timeline' : `from build week ${state.week}`);
    if (state.q.trim()) parts.push(`matching “${state.q.trim()}”`);
    status.textContent = filtering
      ? `${total} ${total === 1 ? 'transmission' : 'transmissions'} ${parts.join(', ')}`
      : `${cards.length} transmissions · featured story above`;

    weekChip.hidden = !state.week;
    weekChip.innerHTML = state.week ? `${state.week === 'off' ? 'Off-timeline' : `Week ${state.week.padStart(2, '0')}`} <span aria-hidden="true">×</span><span class="sr-only">, remove week filter</span>` : '';
    clearBtns.forEach((b) => { if (!b.closest('[data-ml-empty]')) b.hidden = !filtering; });

    channels.forEach((c) => {
      if (c.dataset.channel === state.tag) c.setAttribute('aria-current', 'true');
      else c.removeAttribute('aria-current');
    });

    const visible = new Set(cards.filter(tagAndQuery).map((c) => c.el.dataset.slug!));
    scrub.update(state.week, visible);
    syncUrl();
  }

  function syncUrl() {
    const p = new URLSearchParams(location.search); // keep unrelated params (e.g. ?motion=reduce)
    const put = (k: string, v: string) => (v ? p.set(k, v) : p.delete(k));
    put('tag', state.tag);
    put('q', state.q.trim());
    put('week', state.week);
    const qs = p.toString();
    history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  }

  function scrollToSection(el: HTMLElement) {
    const top = el.getBoundingClientRect().top;
    if (top > 80 && top < innerHeight * 0.5) return; // already in view
    if (ORB.lenis) ORB.lenis.scrollTo(el, { offset: -80, duration: DUR.reveal * 1.2 });
    else el.scrollIntoView({ behavior: ORB.rm ? 'auto' : 'smooth', block: 'start' });
  }

  channels.forEach((c) =>
    c.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (c.getAttribute('aria-disabled') === 'true') return;
      state.tag = c.dataset.channel ?? '';
      state.limit = PAGE;
      apply(true);
    }),
  );

  let t = 0;
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = window.setTimeout(() => { state.q = input.value; state.limit = PAGE; apply(true); }, 160);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && input.value) { e.preventDefault(); input.value = ''; state.q = ''; apply(true); }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); state.q = input.value; apply(true); section?.querySelector<HTMLElement>('.ml-card:not([hidden]) a')?.focus(); });

  more.addEventListener('click', () => {
    const before = cards.filter((c) => !c.el.hidden).length;
    state.limit += PAGE;
    apply(true);
    /* move focus to the first newly revealed card so keyboard users continue from there */
    cards.filter((c) => !c.el.hidden)[before]?.el.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: false });
  });

  weekChip.addEventListener('click', () => { state.week = ''; apply(true); });
  clearBtns.forEach((b) =>
    b.addEventListener('click', () => {
      state.tag = ''; state.q = ''; state.week = ''; state.limit = PAGE; input.value = '';
      apply(true);
      channels[0]?.focus();
    }),
  );

  apply(false);
}
