/* Home page module */
const C = window.COSMOS;
const MC = window.MC;
const esc = MC.esc;

/* ---------- Countdown ---------- */
const finals = new Date(C.nextMission.finals).getTime();
const cells = {};
document.querySelectorAll('[data-cd]').forEach((el) => { cells[el.dataset.cd] = el; });
const sr = document.getElementById('cd-sr');
let lastMinute = -1;
const pad = (n, l = 2) => String(n).padStart(l, '0');
function tick() {
  let ms = Math.max(0, finals - Date.now());
  const d = Math.floor(ms / 864e5); ms -= d * 864e5;
  const h = Math.floor(ms / 36e5); ms -= h * 36e5;
  const m = Math.floor(ms / 6e4); ms -= m * 6e4;
  const s = Math.floor(ms / 1e3);
  cells.d.textContent = pad(d, 3);
  cells.h.textContent = pad(h);
  cells.m.textContent = pad(m);
  cells.s.textContent = pad(s);
  // Screen-reader text changes at most once per minute (role=timer => aria-live off)
  if (m !== lastMinute) {
    lastMinute = m;
    sr.textContent = `${d} days, ${h} hours and ${m} minutes until the ISDC'27 finals, ${C.nextMission.finalsLabel}, ${C.nextMission.venue}.`;
  }
}
tick();
setInterval(tick, 1000);
document.querySelector('.mission-card [data-fill="venue"]').textContent = C.nextMission.venue;
document.querySelector('.mission-card [data-fill="date"]').textContent = C.nextMission.finalsLabel;

/* ---------- Stats ---------- */
const statsEl = document.querySelector('.stats');
statsEl.innerHTML = C.stats.map((s, i) => `
  <li data-reveal style="--d:${i * 80}ms">
    <span class="stat-idx">RD-0${i + 1}</span>
    <span class="stat-num" data-count="${s.value}" data-decimals="${s.decimals || 0}" data-suffix="${esc(s.suffix || '')}">${s.value}${esc(s.suffix || '')}</span>
    <span class="stat-label">${esc(s.label)}</span>
  </li>`).join('');

/* ---------- Events ---------- */
document.querySelector('.event-list').innerHTML = C.events.map((e, i) => `
  <li class="event-card panel hud-frame" data-reveal style="--d:${i * 90}ms">
    <div class="ev-top"><span>EVT-0${i + 1}</span><span>${esc(e.date)}</span></div>
    <p class="ev-metric">${esc(e.metric)}<small>${esc(e.metricLabel)}</small></p>
    <h3 class="ev-name">${esc(e.name)}</h3>
    <a class="ev-link" href="gallery.html#album=${encodeURIComponent(e.album)}">View album<span class="sr-only">: ${esc(e.name)}</span> →</a>
  </li>`).join('');
document.querySelector('.up-list').innerHTML = C.upcoming.map((u) => `
  <li><span class="when">${esc(u.date)}</span><span>${esc(u.name)}</span></li>`).join('');

/* re-run reveal + counters for injected nodes */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    const c = en.target.querySelector('[data-count]');
    if (c) MC.countUp(c);
    io.unobserve(en.target);
  });
}, { threshold: 0.2 });
document.querySelectorAll('.stats [data-reveal], .event-list [data-reveal]').forEach((el) => io.observe(el));

/* ---------- Lazy WebGL Mars ---------- */
const hero = document.querySelector('.hero');
if (MC.canRich()) {
  const start = () => {
    import('./mars.js')
      .then((m) => m.initMars(hero))
      .catch(() => { /* keep the CSS Mars */ });
  };
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  if (document.readyState === 'complete') idle(start, { timeout: 1500 });
  else window.addEventListener('load', () => idle(start, { timeout: 1500 }), { once: true });
}
