/* Countdown digits for [data-countdown] groups. Visual only (aria-hidden digits); the screen-reader
   sentence is updated once with the day count. Pauses while the tab is hidden. */
import '@/scripts/runtime';

const pad = (n: number, w = 2) => String(Math.max(0, n)).padStart(w, '0');

document.querySelectorAll<HTMLElement>('[data-countdown]').forEach((el) => {
  const end = +new Date(el.dataset.countdown!);
  const q = (k: string) => el.querySelector<HTMLElement>(`[data-cd="${k}"]`)!;
  const cd = { d: q('d'), h: q('h'), m: q('m'), s: q('s') };
  const tick = () => {
    const t = Math.max(0, end - Date.now()) / 1000;
    cd.d.textContent = pad(Math.floor(t / 86400), 3);
    cd.h.textContent = pad(Math.floor((t % 86400) / 3600));
    cd.m.textContent = pad(Math.floor((t % 3600) / 60));
    cd.s.textContent = pad(Math.floor(t % 60));
    if (t <= 0) el.classList.add('is-zero');
  };
  tick();
  let id = window.setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => {
    clearInterval(id);
    if (!document.hidden) { tick(); id = window.setInterval(tick, 1000); }
  });
  const sr = el.querySelector<HTMLElement>('[data-cd-sr]');
  const days = Math.ceil((end - Date.now()) / 86400000);
  if (sr && days > 0) sr.textContent = `${days} ${days === 1 ? 'day' : 'days'} to go. ${sr.textContent}`;
});
