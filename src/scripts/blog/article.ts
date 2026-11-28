/* Mission Log article: reading progress hairline, TOC section highlight + mobile collapse,
   share (copy link with toast, Web Share API on touch devices). */
import '@/scripts/runtime';

/* ----- reading progress (tracks the article, not the whole page) ----- */
const bar = document.querySelector<HTMLElement>('[data-progress]');
const article = document.querySelector<HTMLElement>('.ml-art-body');
if (bar && article) {
  let raf = 0;
  const measure = () => {
    raf = 0;
    const r = article.getBoundingClientRect();
    const total = r.height - innerHeight * 0.6;
    const p = total > 0 ? Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / total)) : 1;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(measure); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  measure();
}

/* ----- table of contents ----- */
const details = document.querySelector<HTMLDetailsElement>('[data-toc]');
if (details) {
  const desk = matchMedia('(min-width: 1000px)');
  const sync = () => { details.open = desk.matches; };
  sync();
  desk.addEventListener('change', sync);
  /* keep it open on desktop even if the summary is activated */
  details.addEventListener('toggle', () => { if (desk.matches && !details.open) details.open = true; });

  const links = Array.from(details.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
  const heads = links.map((a) => document.getElementById(a.dataset.tocLink!)).filter((h): h is HTMLElement => !!h);
  const setActive = (id: string) => links.forEach((a) => (a.dataset.tocLink === id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  if (heads.length) {
    /* the last heading above the reading line (30% down the viewport) is the current section */
    let raf = 0;
    const pick = () => {
      raf = 0;
      const line = innerHeight * 0.3;
      let active = '';
      for (const h of heads) if (h.getBoundingClientRect().top <= line) active = h.id;
      setActive(active);
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(pick); }, { passive: true });
    pick();
  }
  /* on mobile, collapse after jumping to a section */
  links.forEach((a) => a.addEventListener('click', () => { if (!desk.matches) details.open = false; }));
}

/* ----- share ----- */
const share = document.querySelector<HTMLElement>('[data-share]');
if (share) {
  const url = share.dataset.url ?? location.href;
  const title = share.dataset.title ?? document.title;
  const toast = share.querySelector<HTMLElement>('[data-toast]')!;
  let tT = 0;
  const say = (msg: string) => {
    clearTimeout(tT);
    toast.textContent = msg;
    toast.classList.add('is-on');
    tT = window.setTimeout(() => { toast.classList.remove('is-on'); window.setTimeout(() => (toast.textContent = ''), 300); }, 2200);
  };
  share.querySelector('[data-copy]')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      say('Link copied');
    } catch {
      say('Copy failed: copy the address bar instead');
    }
  });
  const native = share.querySelector<HTMLElement>('[data-native]');
  if (native && typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
    native.hidden = false;
    native.querySelector('button')?.addEventListener('click', () => {
      navigator.share({ title, url }).catch(() => { /* dismissed */ });
    });
  }
}
