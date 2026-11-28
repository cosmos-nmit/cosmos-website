/* IRoC-U 2026 · ASCEND page: pinned 3D build breakdown (lazy Three.js) with a hairline-diagram fallback,
   step-lit mission phases, the architecture diagram drawing on scroll, novelty loops and the sortie Gantt. */
import { ORB, gsap, ScrollTrigger, EASE } from '@/scripts/runtime';
import { labelAlpha } from '@/scripts/isdc/parts';
import type { AscendPart } from '@/content/seed/iroc';

/* ---------- Build breakdown ---------- */
const scene = document.querySelector<HTMLElement>('.scene');
const dataEl = document.getElementById('ascend-data');
if (scene && dataEl) {
  const { items } = JSON.parse(dataEl.textContent || '{}') as { items: AscendPart[] };
  const partLis = Array.from(scene.querySelectorAll<HTMLLIElement>('.parts-index li'));
  const seqRows = Array.from(scene.querySelectorAll<HTMLElement>('.seq-row'));
  const seqBar = scene.querySelector<HTMLElement>('.seq-bar span')!;
  const seqPct = scene.querySelector<HTMLElement>('.seq-pct')!;

  const hud = (p: number) => {
    const phase = p < 0.22 ? 0 : p < 0.6 ? 1 : 2;
    seqRows.forEach((r, i) => r.classList.toggle('is-on', i === phase));
    seqBar.style.transform = `scaleX(${p.toFixed(3)})`;
    seqPct.textContent = String(Math.round(p * 100)).padStart(3, '0') + '%';
    partLis.forEach((li, i) => li.classList.toggle('is-on', labelAlpha(p, i) > 0.5));
    scene.classList.toggle('labels-on', p > 0.56);
  };

  /* Static fallback: the hairline drawing with numbered hotspots. */
  const set2D = () => {
    scene.dataset.mode = '2d';
    const wrap = scene.querySelector<HTMLElement>('.hotspots')!;
    const pop = wrap.querySelector<HTMLElement>('.hotspot-pop')!;
    const btns = Array.from(wrap.querySelectorAll<HTMLButtonElement>('.hotspot'));
    let pinned: HTMLButtonElement | null = null;
    const show = (b: HTMLButtonElement) => {
      const i = Number(b.dataset.i), c = items[i];
      pop.innerHTML = `<b>${ORB.esc(c.title)}</b>${ORB.esc(c.text)}`;
      pop.style.left = `${c.fx * 100}%`; pop.style.top = `${c.fy * 100}%`;
      pop.classList.toggle('flip', c.fx > 0.55); pop.hidden = false;
      btns.forEach((x) => x.setAttribute('aria-expanded', String(x === b)));
      partLis.forEach((li, k) => li.classList.toggle('is-on', k === i));
    };
    const hide = () => {
      pop.hidden = true; pinned = null;
      btns.forEach((x) => x.setAttribute('aria-expanded', 'false'));
      partLis.forEach((li) => li.classList.remove('is-on'));
    };
    btns.forEach((b) => {
      b.addEventListener('mouseenter', () => show(b));
      b.addEventListener('focus', () => show(b));
      b.addEventListener('mouseleave', () => { if (pinned !== b) { if (pinned) show(pinned); else hide(); } });
      b.addEventListener('blur', () => { if (pinned !== b) hide(); });
      b.addEventListener('click', () => { if (pinned === b) hide(); else { pinned = b; show(b); } });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) hide(); });
  };

  if (ORB.canRich()) {
    scene.dataset.mode = '3d';
    let api: { setProgress(p: number): void } | null = null, progress = 0;
    const st = ScrollTrigger.create({
      trigger: scene, start: 'top top', end: '+=150%', pin: true, pinSpacing: true,
      onUpdate: (self) => { progress = self.progress; hud(progress); api?.setProgress(progress); },
    });
    hud(0);
    const load = async () => {
      try {
        const [THREE, mod] = await Promise.all([import('three'), import('./ascend3d')]);
        api = mod.initAscend(THREE, {
          host: scene,
          canvas: scene.querySelector<HTMLCanvasElement>('.scene-canvas')!,
          labelsEl: scene.querySelector<HTMLElement>('.scene-labels')!,
          linesEl: scene.querySelector<SVGSVGElement>('.scene-lines')!,
          items, labelAlpha,
        });
        api.setProgress(progress);
        scene.classList.add('is-ready');
      } catch (err) {
        console.warn('3D breakdown unavailable, showing the drawing.', err);
        st.kill(true); set2D(); ScrollTrigger.refresh();
      }
    };
    /* Wait for the visitor's first scroll/touch/key (or a page opened mid-scroll), so Three.js never
       competes with the first paint; then load as the section comes within ~1 viewport. */
    const arm = () => {
      ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach((t) => window.removeEventListener(t, arm));
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '600px 0px' });
      io.observe(scene);
    };
    if (window.scrollY > 0) arm();
    else ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach((t) => window.addEventListener(t, arm, { once: true, passive: true }));
  } else {
    set2D();
  }
}

/* ---------- Mission phases: the schematic lights up step by step ---------- */
document.querySelectorAll<HTMLElement>('.mission').forEach((art) => {
  const schem = art.querySelector<HTMLElement>('.schem')!;
  const label = art.querySelector<HTMLElement>('.schem-step')!;
  const steps = Array.from(art.querySelectorAll<HTMLElement>('.mstep'));
  if (!steps.length) return;
  const setActive = (n: number) => {
    schem.dataset.active = String(n);
    label.textContent = `Step ${n}/${steps.length}`;
    steps.forEach((s, i) => s.classList.toggle('is-on', i === n - 1));
  };
  if (ORB.rm) {
    schem.dataset.active = 'all';
    label.textContent = `Steps 1–${steps.length}`;
    steps.forEach((s) => s.classList.add('is-on'));
    return;
  }
  const mid = { rootMargin: '-45% 0px -45% 0px' };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setActive(steps.indexOf(en.target as HTMLElement) + 1); });
  }, mid);
  steps.forEach((s) => io.observe(s));
  new IntersectionObserver((en) => { const e = en[0]; if (!e.isIntersecting && e.boundingClientRect.top > 0) setActive(0); }, mid).observe(steps[0]);
});

/* ---------- Architecture: blocks, then wires, then labels draw in, tied to scroll ---------- */
const arch = document.querySelector<SVGSVGElement>('.arch-svg');
if (arch && !ORB.rm) {
  const boxes = arch.querySelectorAll('.ar-boxes .ar-box');
  const wires = arch.querySelectorAll('.ar-wires .ar-wire');
  const lbls = arch.querySelectorAll('.ar-lbls > *');
  const group = arch.querySelectorAll('.ar-group, .ar-g');
  gsap.set([...boxes, ...wires], { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(lbls, { opacity: 0 });
  gsap.set(group, { opacity: 0 });
  gsap.timeline({ defaults: { ease: EASE.none }, scrollTrigger: { trigger: arch, start: 'top 80%', end: 'center 45%', scrub: 0.6 } })
    .to(boxes, { strokeDashoffset: 0, duration: 1, stagger: 0.05 })
    .to(group, { opacity: 1, duration: 0.4 }, 0.3)
    .to(wires, { strokeDashoffset: 0, duration: 1, stagger: 0.06 }, 0.6)
    .to(lbls, { opacity: 1, duration: 0.5, stagger: 0.01 }, 1.2);
}

/* ---------- Novelty loops: run only while on screen ---------- */
const novs = document.querySelectorAll<HTMLElement>('.nov');
if (novs.length && !ORB.rm) {
  const io = new IntersectionObserver((en) => en.forEach((e) => e.target.classList.toggle('is-on', e.isIntersecting)), { threshold: 0.2 });
  novs.forEach((n) => io.observe(n));
}

/* ---------- Sortie Gantt: bars draw in once the chart is in view ---------- */
document.querySelectorAll<HTMLElement>('.gantt').forEach((g) => {
  if (ORB.rm) g.classList.add('is-in');
  else new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { g.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.3 }).observe(g);
});
