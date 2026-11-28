/* COSMOS · Variant C · Drone page (structure follows Variant A at the client's request; styled as C).
   Pinned 3D exploded view (lazy Three.js) with CAD + hotspot fallback; step-lit mission schematics; telemetry Gantt. */
const C = window.COSMOS, ORB = window.ORB, esc = ORB.esc, D = C.drone;
const pad = (n) => String(n).padStart(2, '0');
const NOW_WEEK = 11; // content: current week is about week 11–12 -> marker on the W11/W12 boundary

document.querySelectorAll('[data-fill="date"]').forEach((el) => { el.textContent = C.nextMission.finalsLabel; });
document.querySelectorAll('[data-fill="venue"]').forEach((el) => { el.textContent = C.nextMission.venue; });

/* ---------- Parts (callouts + avionics revealed by the explode) ---------- */
const DIMS = { prop: '10 × 4.5 in', arm: 'Ø 12 / 10 mm tube' };
const avionics = [
  { id: 'fc', title: 'Flight controller', text: 'Pixhawk 6C Mini, ArduPilot', avx: true },
  { id: 'esc', title: '4-in-1 ESC', text: 'BotDrive, 50 A per channel', avx: true },
  { id: 'rx', title: 'Receivers', text: 'DBR4 (Pilot A) and RP1 V2 (Pilot B)', avx: true },
  { id: 'batt', title: 'Battery', text: '4S 2200 mAh LiPo, 14.8 V', avx: true }
];
const items = D.callouts.map((c) => ({ id: c.id, title: c.title, text: c.text, dim: DIMS[c.id] })).concat(avionics);
const partsEl = document.querySelector('.parts-index');
partsEl.innerHTML = items.map((it) => `<li data-id="${it.id}"><b>${esc(it.title)}</b><span>${esc(it.text)}</span></li>`).join('');
const partLis = [...partsEl.children];
const labelAlpha = (p, i) => Math.min(1, Math.max(0, (p - (0.6 + i * 0.022)) / 0.08));

const scene = document.querySelector('.scene');
const seqRows = [...scene.querySelectorAll('.seq-row')];
const seqBar = scene.querySelector('.seq-bar span'), seqPct = scene.querySelector('.seq-pct');
function hud(p) {
  const phase = p < 0.22 ? 0 : p < 0.6 ? 1 : 2;
  seqRows.forEach((r, i) => r.classList.toggle('is-on', i === phase));
  seqBar.style.transform = `scaleX(${p.toFixed(3)})`;
  seqPct.textContent = pad(Math.round(p * 100)).padStart(3, '0') + '%';
  partLis.forEach((li, i) => li.classList.toggle('is-on', labelAlpha(p, i) > 0.5));
  scene.classList.toggle('labels-on', p > 0.56);
}

/* Static fallback: CAD render with numbered hotspots (reduced motion, low power, no WebGL, load failure) */
function set2D() {
  scene.dataset.mode = '2d';
  const wrap = scene.querySelector('.hotspots');
  wrap.innerHTML = D.callouts.map((c, i) => `<button type="button" class="hotspot" style="left:${c.x * 100}%;top:${c.y * 100}%" aria-expanded="false" aria-describedby="hs-pop" data-i="${i}" aria-label="${esc(c.title)}">${pad(i + 1)}</button>`).join('') +
    '<div class="hotspot-pop" id="hs-pop" role="tooltip" hidden></div>';
  const pop = wrap.querySelector('.hotspot-pop'), btns = [...wrap.querySelectorAll('.hotspot')];
  let pinned = null;
  const show = (b) => {
    const c = D.callouts[+b.dataset.i];
    pop.innerHTML = `<b>${esc(c.title)}</b>${esc(c.text)}`;
    pop.style.left = (c.x * 100) + '%'; pop.style.top = (c.y * 100) + '%';
    pop.classList.toggle('flip', c.x > 0.55); pop.hidden = false;
    btns.forEach((x) => x.setAttribute('aria-expanded', String(x === b)));
    partLis.forEach((li, i) => li.classList.toggle('is-on', i === +b.dataset.i));
  };
  const hide = () => { pop.hidden = true; btns.forEach((x) => x.setAttribute('aria-expanded', 'false')); pinned = null; partLis.forEach((li) => li.classList.remove('is-on')); };
  btns.forEach((b) => {
    b.addEventListener('mouseenter', () => show(b));
    b.addEventListener('focus', () => show(b));
    b.addEventListener('mouseleave', () => { if (pinned !== b) (pinned ? show(pinned) : hide()); });
    b.addEventListener('blur', () => { if (pinned !== b) hide(); });
    b.addEventListener('click', () => { if (pinned === b) hide(); else { pinned = b; show(b); } });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) hide(); });
}

if (ORB.canRich() && window.ScrollTrigger) {
  scene.dataset.mode = '3d';
  let api = null, progress = 0;
  const st = ScrollTrigger.create({
    trigger: scene, start: 'top top', end: '+=150%', pin: true, pinSpacing: true,
    onUpdate: (self) => { progress = self.progress; hud(progress); if (api) api.setProgress(progress); }
  });
  hud(0);
  const load = () => import('./drone3d.js').then((m) => {
    api = m.initDrone({
      host: scene, canvas: scene.querySelector('.scene-canvas'),
      labelsEl: scene.querySelector('.scene-labels'), linesEl: scene.querySelector('.scene-lines'), items, labelAlpha
    });
    api.setProgress(progress);
    scene.classList.add('is-ready');
  }).catch((err) => {
    console.warn('3D breakdown unavailable, showing the CAD render.', err);
    st.kill(true); set2D(); ScrollTrigger.refresh();
  });
  const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '800px 0px' });
  io.observe(scene);
} else {
  set2D();
}

/* ---------- Specs ---------- */
document.querySelector('.spec-grid').innerHTML = D.specs.map(([k, v], i) =>
  `<div><dt>${esc(k)} <i aria-hidden="true">S-${pad(i + 1)}</i></dt><dd>${esc(v)}</dd></div>`).join('');

/* ---------- Missions: schematic lights up step by step ---------- */
C.missions.forEach((m) => {
  const art = document.querySelector(`.mission[data-mission="${m.key}"]`);
  art.querySelector(`[data-fill-mission="${m.key}"]`).textContent = m.summary;
  const ol = art.querySelector('.msteps');
  ol.innerHTML = m.steps.map((s) => `<li class="mstep"><h4>${esc(s.t)}</h4><p>${esc(s.d)}</p></li>`).join('');
  const schem = art.querySelector('.schem'), label = art.querySelector('.schem-step'), steps = [...ol.children];
  const setActive = (n) => {
    schem.dataset.active = String(n);
    label.textContent = `Step ${n}/${steps.length}`;
    steps.forEach((s, i) => s.classList.toggle('is-on', i === n - 1));
  };
  if (ORB.rm) { schem.dataset.active = 'all'; label.textContent = `Steps 1–${steps.length}`; steps.forEach((s) => s.classList.add('is-on')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setActive(steps.indexOf(en.target) + 1); });
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => io.observe(s));
  new IntersectionObserver((en) => { const e = en[0]; if (!e.isIntersecting && e.boundingClientRect.top > 0) setActive(0); }, { rootMargin: '-45% 0px -45% 0px' }).observe(steps[0]);
});

/* ---------- Telemetry Gantt ---------- */
const gantt = document.querySelector('.gantt');
gantt.style.setProperty('--now', NOW_WEEK);
const weeks = ['<span></span>'];
for (let w = 1; w <= 21; w++) weeks.push(`<span class="${w === NOW_WEEK || w === NOW_WEEK + 1 ? 'cur' : ''}">W${pad(w)}</span>`);
gantt.querySelector('.g-weeks').innerHTML = weeks.join('');
const stateLabel = { done: 'done', active: 'in progress', crit: 'critical path', float: 'has float', milestone: 'milestone' };
gantt.querySelector('.g-rows').innerHTML = C.timeline.map((t, i) => `
  <li class="g-row">
    <span class="g-name"><i aria-hidden="true">${pad(t.id)}</i>${esc(t.name)}</span>
    <span class="g-bar ${t.state}" style="grid-column:${t.s + 1} / ${t.e + 2};--i:${i}"><span class="sr-only">: week${t.s === t.e ? ' ' + t.s : 's ' + t.s + ' to ' + t.e}, ${stateLabel[t.state]}</span></span>
  </li>`).join('');
const fill = document.createElement('div'); fill.className = 'g-fill'; fill.setAttribute('aria-hidden', 'true'); gantt.appendChild(fill);
new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { gantt.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.3 }).observe(gantt);

/* ---------- Components ---------- */
document.querySelector('.cmp-grid').innerHTML = D.components.map((c, i) => `
  <li class="cmp" data-reveal>
    <div class="cmp-img"><img src="../shared/assets/components/${esc(c.img)}" alt="${esc(c.name)}" width="600" height="600" loading="lazy" decoding="async"></div>
    <span class="cmp-id" aria-hidden="true">C-${pad(i + 1)}</span>
    <h3>${esc(c.name)}</h3><p>${esc(c.role)}</p>
  </li>`).join('');

/* ---------- Comms ---------- */
document.querySelector('.comms-table tbody').innerHTML = D.links.map((l) => `
  <tr><td>${esc(l.link)}</td><td class="hw" data-label="Hardware">${esc(l.hw)}</td><td class="band" data-label="Band">${esc(l.band)}</td><td data-label="Notes">${esc(l.note)}</td></tr>`).join('');

if (window.ScrollTrigger) window.addEventListener('load', () => ScrollTrigger.refresh());
