/* "Survey Field": an infinite, wrapping, draggable WebGL canvas of photo planes.
   Ported from prototypes/a-mission-control/js/field.js and restyled in Variant C's language:
   paper (or soft navy) ground, navy hairline survey grid and frames, an orange focus marker.
   Loaded on demand by gallery.ts with a dynamic import, so three.js is only fetched when needed.

   Performance with hundreds of images:
   - one shared PlaneGeometry; one small ShaderMaterial per slot that shares the theme/velocity uniforms;
   - textures load only for planes near the viewport (max 6 requests in flight) and are released
     (disposed) once every plane using them is far away; until then a plane shows an empty frame;
   - planes outside the viewport are hidden, and frames render only while something moves. */
import * as THREE from 'three';
import { ORB } from '@/scripts/runtime';
import type { GItem, FieldApi } from './types';

const VERT = /* glsl */ `
uniform vec2 uVel; uniform vec2 uView;
varying vec2 vUv; varying float vDepth;
void main(){
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  float speed = clamp(length(uVel) / 40.0, 0.0, 1.0);
  vec2 n = w.xy / uView;
  float bulge = dot(n, n);
  w.z -= bulge * 240.0 * speed;                                  // the field curves away while moving
  w.xy -= uVel * (0.6 + 0.4 * sin(uv.y * 3.14159)) * 0.22;      // slight trailing bend
  vDepth = bulge * speed;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uLoaded; uniform float uAlpha; uniform float uHover; uniform float uFocus;
uniform float uVideo; uniform vec2 uSize; uniform vec3 uInk; uniform vec3 uBg; uniform vec3 uSig;
varying vec2 vUv; varying float vDepth;
void main(){
  vec2 px = vUv * uSize;
  vec2 cd = min(px, uSize - px);
  float edge = min(cd.x, cd.y);
  vec3 ph = mix(uBg, uInk, 0.05);
  // empty frame: a faint diagonal hairline until the photo arrives
  float diag = (1.0 - smoothstep(0.0, 1.2, abs(px.x * uSize.y / uSize.x - px.y))) * (1.0 - uLoaded);
  ph = mix(ph, uInk, diag * 0.12);
  vec3 c = mix(ph, texture2D(uMap, vUv).rgb, uLoaded);
  float dim = 1.0 - uAlpha;
  float g = dot(c, vec3(.299, .587, .114));
  c = mix(c, vec3(g), clamp(dim * 1.4, 0.0, 1.0));
  c = mix(c, uBg, dim * 0.78);
  c = mix(c, uBg, vDepth * 0.25);
  // navy hairline frame
  c = mix(c, uInk, (1.0 - smoothstep(0.6, 1.4, edge)) * (0.5 - dim * 0.3));
  // video badge (cream triangle in a navy disc)
  if (uVideo > 0.5) {
    vec2 p = (vUv - .5) * uSize;
    float r = length(p);
    c = mix(c, vec3(.07, .067, .2), (1.0 - smoothstep(24.0, 25.5, r)) * .78 * uAlpha);
    vec2 q = p + vec2(3.0, 0.0);
    float tri = step(-8.0, q.x) * step(q.x, 11.0) * step(abs(q.y), (11.0 - q.x) * 0.55);
    c = mix(c, vec3(.965, .922, .851), tri * uAlpha);
  }
  // hover: 2px orange frame
  c = mix(c, uSig, (1.0 - smoothstep(1.6, 2.6, edge)) * uHover);
  // focus marker: orange corner brackets on the plane under the reticle
  float corner = step(cd.x, 16.0) * step(cd.y, 16.0) * (1.0 - step(2.5, edge));
  c = mix(c, uSig, corner * uFocus);
  gl_FragColor = vec4(c, 1.0);
}`;

const BG_VERT = /* glsl */ `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BG_FRAG = /* glsl */ `
uniform vec2 uOff; uniform vec2 uCell; uniform vec2 uRes; uniform float uDpr; uniform vec3 uInk; uniform vec3 uBg;
void main(){
  vec2 p = gl_FragCoord.xy / uDpr;
  p.y = uRes.y - p.y;
  p += uOff + uCell * 0.5;
  vec2 g = mod(p, uCell);
  vec2 d = min(g, uCell - g);
  float line = 1.0 - smoothstep(0.0, 1.0, min(d.x, d.y));
  float cross = step(min(d.x, d.y), 0.75) * step(max(d.x, d.y), 6.0);
  vec3 c = mix(uBg, uInk, line * 0.075 + cross * 0.32);
  gl_FragColor = vec4(c, 1.0);
}`;

const THEMES = {
  light: { bg: '#FBF7EF', ink: '#23215A', sig: '#D2572A', map: 'rgba(35,33,90,', view: '#B5461F' },
  dark: { bg: '#121133', ink: '#F6EBD9', sig: '#E3713F', map: 'rgba(246,235,217,', view: '#EF9169' },
} as const;
const v3 = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

interface Slot {
  k: number; idx: number; it: GItem; mesh: THREE.Mesh; mat: THREE.ShaderMaterial;
  col: number; row: number; jx: number; jy: number;
  bx: number; by: number; x: number; y: number; w: number; h: number;
  want: boolean; alpha: number; target: number; hover: number; focus: number; loaded: number; loadT: number;
}
interface TexEntry { tex: THREE.Texture | null; refs: number; state: 'idle' | 'queued' | 'loading' | 'ready' }

export function initField(opts: { el: HTMLElement; items: GItem[]; onOpen: (idx: number, rect: DOMRect) => void }): FieldApi {
  const { el, items, onOpen } = opts;
  const canvas = el.querySelector<HTMLCanvasElement>('.field__canvas')!;
  const focusEl = el.querySelector<HTMLElement>('.field__focus')!;
  const hudSector = el.querySelector<HTMLElement>('[data-fh-sector]')!;
  const hudXY = el.querySelector<HTMLElement>('[data-fh-xy]')!;
  const hudCap = el.querySelector<HTMLElement>('[data-fh-cap]')!;
  const map = el.querySelector<HTMLCanvasElement>('.fh__map canvas')!;
  const mctx = map.getContext('2d')!;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(ORB.dprCap());
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 6000);
  const loader = new THREE.TextureLoader();
  const geo = new THREE.PlaneGeometry(1, 1, 12, 12);
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;

  /* shared uniforms */
  const U = {
    uInk: { value: new THREE.Vector3() }, uBg: { value: new THREE.Vector3() }, uSig: { value: new THREE.Vector3() },
    uVel: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2(1, 1) },
  };
  let theme: keyof typeof THEMES = 'light';
  function applyTheme() {
    theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const t = THEMES[theme];
    U.uInk.value.copy(v3(t.ink)); U.uBg.value.copy(v3(t.bg)); U.uSig.value.copy(v3(t.sig));
    dirty = true;
  }

  /* background survey grid: a full-screen quad drawn first */
  const bgU = { uOff: { value: new THREE.Vector2() }, uCell: { value: new THREE.Vector2(100, 100) }, uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uInk: U.uInk, uBg: U.uBg };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: BG_VERT, fragmentShader: BG_FRAG, uniforms: bgU, depthTest: false, depthWrite: false }));
  bg.frustumCulled = false; bg.renderOrder = -1;
  scene.add(bg);

  /* slots: a wrapping grid big enough to hold every item at least once */
  const n = items.length;
  const COLS = Math.max(8, Math.ceil(Math.sqrt(n * 1.6)));
  const ROWS = Math.max(5, Math.ceil(n / COLS));
  const slots: Slot[] = [];
  for (let k = 0; k < COLS * ROWS; k++) {
    const idx = k % n, it = items[idx];
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        ...U,
        uMap: { value: blank }, uLoaded: { value: 0 }, uAlpha: { value: 1 }, uHover: { value: 0 }, uFocus: { value: 0 },
        uVideo: { value: it.type === 'video' ? 1 : 0 }, uSize: { value: new THREE.Vector2(1, 1) },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false; mesh.visible = false;
    scene.add(mesh);
    const jx = Math.sin(k * 12.9898) * 0.5, jy = Math.cos(k * 78.233) * 0.5;
    slots.push({ k, idx, it, mesh, mat, col: k % COLS, row: Math.floor(k / COLS), jx, jy, bx: 0, by: 0, x: 0, y: 0, w: 1, h: 1, want: false, alpha: 1, target: 1, hover: 0, focus: 0, loaded: 0, loadT: 0 });
  }

  /* ---------- textures: near-viewport only, refcounted, max 6 in flight ---------- */
  const tex = new Map<number, TexEntry>();
  const queue: number[] = [];
  let inflight = 0;
  const entry = (idx: number) => { let e = tex.get(idx); if (!e) { e = { tex: null, refs: 0, state: 'idle' }; tex.set(idx, e); } return e; };
  function pump() {
    while (inflight < 6 && queue.length) {
      const idx = queue.shift()!;
      const e = entry(idx);
      if (e.refs <= 0) { e.state = 'idle'; continue; }
      e.state = 'loading'; inflight++;
      loader.load(items[idx].field, (t) => {
        inflight--;
        if (e.refs <= 0) { t.dispose(); e.state = 'idle'; pump(); return; }
        t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2;
        e.tex = t; e.state = 'ready';
        slots.forEach((s) => { if (s.idx === idx && s.want) bind(s, t); });
        kick(); pump();
      }, undefined, () => { inflight--; e.state = 'idle'; pump(); });
    }
  }
  function bind(s: Slot, t: THREE.Texture) { s.mat.uniforms.uMap.value = t; s.loadT = 1; }
  function acquire(s: Slot) {
    s.want = true;
    const e = entry(s.idx);
    e.refs++;
    if (e.state === 'ready' && e.tex) { bind(s, e.tex); s.loaded = 1; s.mat.uniforms.uLoaded.value = 1; }
    else if (e.state === 'idle') { e.state = 'queued'; queue.push(s.idx); pump(); }
  }
  function release(s: Slot) {
    s.want = false;
    s.mat.uniforms.uMap.value = blank; s.loaded = 0; s.loadT = 0; s.mat.uniforms.uLoaded.value = 0;
    const e = entry(s.idx);
    e.refs--;
    if (e.refs <= 0 && e.state === 'ready' && e.tex) { e.tex.dispose(); e.tex = null; e.state = 'idle'; }
  }

  /* ---------- layout ---------- */
  let W = 1, H = 1, cw = 300, ch = 360, totalW = 1, totalH = 1, dirty = true;
  function layout() {
    W = el.clientWidth || 1; H = el.clientHeight || 1;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.z = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); // 1 unit = 1 css px at z = 0
    camera.updateProjectionMatrix();
    cw = Math.max(W < 700 ? 180 : 240, W / 6.4);
    ch = cw * 1.12;
    totalW = cw * COLS; totalH = ch * ROWS;
    U.uView.value.set(W, H);
    bgU.uCell.value.set(cw, ch * 0.5); bgU.uRes.value.set(W, H); bgU.uDpr.value = renderer.getPixelRatio();
    slots.forEach((s) => {
      const aspect = s.it.w / s.it.h, bw = cw * 0.78, bh = ch * 0.7;
      if (aspect > bw / bh) { s.w = bw; s.h = bw / aspect; } else { s.h = bh; s.w = bh * aspect; }
      s.bx = s.col * cw + s.jx * cw * 0.08;
      s.by = s.row * ch + (s.col % 2) * ch * 0.5 + s.jy * ch * 0.06;
      (s.mat.uniforms.uSize.value as THREE.Vector2).set(s.w, s.h);
    });
    dirty = true;
  }

  /* ---------- motion state ---------- */
  const pos = { x: 0, y: 0 }, tgt = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, inertia = { x: 0, y: 0 };
  let active = false, visible = true, raf = 0, focusSlot: Slot | null = null, hoverSlot: Slot | null = null;
  const wrap = (v: number, t: number) => ((v % t) + t) % t;

  function placeSlots() {
    const speed = Math.min(1, Math.hypot(vel.x, vel.y) / 60);
    U.uVel.value.set(-vel.x, vel.y);
    bgU.uOff.value.set(pos.x - W / 2, pos.y - H / 2);
    const nearX = W * 0.6 + cw, nearY = H * 0.6 + ch, farX = W * 1.2 + cw * 2, farY = H * 1.2 + ch * 2;
    for (const s of slots) {
      s.x = wrap(s.bx - pos.x + totalW / 2, totalW) - totalW / 2;
      s.y = wrap(s.by - pos.y + totalH / 2, totalH) - totalH / 2;
      const ax = Math.abs(s.x), ay = Math.abs(s.y);
      s.mesh.visible = ax < W / 2 + s.w && ay < H / 2 + s.h + 60;
      if (s.mesh.visible) {
        const sc = 1 - speed * 0.05 + s.hover * 0.025;
        s.mesh.position.set(s.x, -s.y, 0);
        s.mesh.scale.set(s.w * sc, s.h * sc, 1);
      }
      if (!s.want && ax < nearX && ay < nearY) acquire(s);
      else if (s.want && (ax > farX || ay > farY)) release(s);
    }
  }

  let lastSector = '', lastXY = '';
  function hud() {
    const sx = Math.round(pos.x / cw), sy = Math.round(pos.y / ch);
    const f = (v: number, a: string, b: string) => (v >= 0 ? a : b) + String(Math.abs(v)).padStart(2, '0');
    const sector = `Sector ${f(sx, 'E', 'W')} · ${f(-sy, 'N', 'S')}`;
    if (sector !== lastSector) { hudSector.textContent = sector; lastSector = sector; }
    const g = (v: number) => (v >= 0 ? '+' : '−') + String(Math.abs(Math.round(v))).padStart(4, '0');
    const xy = `X ${g(pos.x)} · Y ${g(-pos.y)}`;
    if (xy !== lastXY) { hudXY.textContent = xy; lastXY = xy; }
    const t = THEMES[theme];
    const mw = map.width, mh = map.height, kx = mw / totalW, ky = mh / totalH;
    mctx.clearRect(0, 0, mw, mh);
    for (const s of slots) {
      mctx.fillStyle = t.map + (s.target > 0.5 ? '.62)' : '.14)');
      const x = wrap(s.bx, totalW) * kx, y = wrap(s.by, totalH) * ky;
      mctx.fillRect(x - (s.w * kx) / 2, y - (s.h * ky) / 2, Math.max(1, s.w * kx), Math.max(1, s.h * ky));
    }
    mctx.strokeStyle = t.view; mctx.lineWidth = 1.5;
    const vx = wrap(pos.x - W / 2 + totalW, totalW) * kx, vy = wrap(pos.y - H / 2 + totalH, totalH) * ky;
    for (const ox of [0, -mw]) for (const oy of [0, -mh]) mctx.strokeRect(vx + ox, vy + oy, W * kx, H * ky);
  }

  /* ---------- input ---------- */
  function pick(cx: number, cy: number): Slot | null {
    const r = el.getBoundingClientRect();
    const px = cx - r.left - W / 2, py = cy - r.top - H / 2;
    for (const s of slots) {
      if (!s.mesh.visible || s.target < 0.5) continue;
      if (Math.abs(px - s.x) <= s.w / 2 && Math.abs(py - s.y) <= s.h / 2) return s;
    }
    return null;
  }
  function caption(s: Slot | null) {
    hudCap.textContent = s ? `${s.it.caption}${s.it.type === 'video' ? ' · video' : ''}` : '';
  }
  function setHover(s: Slot | null) {
    if (s === hoverSlot) return;
    hoverSlot = s;
    el.classList.toggle('is-hover', !!s);
    caption(s ?? focusSlot);
    kick();
  }
  function nearestCentre(): Slot | null {
    let best: Slot | null = null, bd = Infinity;
    for (const s of slots) { if (s.target < 0.5) continue; const d = s.x * s.x + s.y * s.y; if (d < bd) { bd = d; best = s; } }
    return best;
  }
  function rectOf(s: Slot) {
    const r = el.getBoundingClientRect();
    return new DOMRect(r.left + W / 2 + s.x - s.w / 2, r.top + H / 2 + s.y - s.h / 2, s.w, s.h);
  }

  let drag: { lx: number; ly: number; moved: number; vx: number; vy: number } | null = null;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    focusEl.setPointerCapture(e.pointerId);
    drag = { lx: e.clientX, ly: e.clientY, moved: 0, vx: 0, vy: 0 };
    inertia.x = inertia.y = 0;
    el.classList.add('is-dragging');
  };
  const onMove = (e: PointerEvent) => {
    if (!drag) { if (e.pointerType === 'mouse') setHover(pick(e.clientX, e.clientY)); return; }
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
    drag.lx = e.clientX; drag.ly = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    tgt.x -= dx; tgt.y -= dy;
    drag.vx = drag.vx * 0.6 + dx * 0.4; drag.vy = drag.vy * 0.6 + dy * 0.4;
    kick();
  };
  const onUp = (e: PointerEvent) => {
    if (!drag) return;
    el.classList.remove('is-dragging');
    if (drag.moved < 6) { const s = pick(e.clientX, e.clientY); if (s) onOpen(s.idx, rectOf(s)); }
    else { inertia.x = -drag.vx; inertia.y = -drag.vy; }
    drag = null; kick();
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : 1;
    const horiz = e.shiftKey && !e.deltaX;
    tgt.x += (horiz ? e.deltaY : e.deltaX) * k;
    tgt.y += (horiz ? 0 : e.deltaY) * k;
    kick();
  };
  const onKey = (e: KeyboardEvent) => {
    const sx = e.shiftKey ? cw * 2 : cw * 0.75, sy = e.shiftKey ? ch * 2 : ch * 0.75;
    const m: Record<string, [number, number]> = { ArrowLeft: [-sx, 0], ArrowRight: [sx, 0], ArrowUp: [0, -sy], ArrowDown: [0, sy] };
    if (m[e.key]) { e.preventDefault(); tgt.x += m[e.key][0]; tgt.y += m[e.key][1]; kick(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const s = nearestCentre(); if (s) onOpen(s.idx, rectOf(s)); }
  };
  focusEl.addEventListener('pointerdown', onDown);
  focusEl.addEventListener('pointermove', onMove);
  focusEl.addEventListener('pointerup', onUp);
  focusEl.addEventListener('pointercancel', onUp);
  focusEl.addEventListener('pointerleave', () => { if (!drag) setHover(null); });
  focusEl.addEventListener('wheel', onWheel, { passive: false });
  focusEl.addEventListener('keydown', onKey);

  /* ---------- loop (renders only while something moves) ---------- */
  let last = performance.now();
  function frame(now: number) {
    raf = 0;
    if (!active || !visible) return;
    const dt = Math.min(2.5, (now - last) / 16.67); last = now;
    tgt.x += inertia.x * dt; tgt.y += inertia.y * dt;
    const decay = Math.pow(0.93, dt); inertia.x *= decay; inertia.y *= decay;
    if (Math.abs(inertia.x) < 0.02) inertia.x = 0;
    if (Math.abs(inertia.y) < 0.02) inertia.y = 0;
    const ease = 1 - Math.pow(1 - 0.14, dt);
    const nx = pos.x + (tgt.x - pos.x) * ease, ny = pos.y + (tgt.y - pos.y) * ease;
    vel.x = (nx - pos.x) / dt; vel.y = (ny - pos.y) / dt;
    pos.x = nx; pos.y = ny;
    let moving = Math.abs(vel.x) + Math.abs(vel.y) > 0.05 || !!inertia.x || !!inertia.y;
    if (moving || dirty) placeSlots();
    const f = nearestCentre();
    if (f !== focusSlot) { focusSlot = f; if (!hoverSlot) caption(f); }
    const k = Math.min(1, 0.2 * dt), ka = Math.min(1, 0.12 * dt);
    for (const s of slots) {
      const h = s === hoverSlot ? 1 : 0, fo = s === focusSlot ? 1 : 0;
      s.hover += (h - s.hover) * k; s.focus += (fo - s.focus) * k;
      s.alpha += (s.target - s.alpha) * ka; s.loaded += (s.loadT - s.loaded) * ka;
      // snap when close, so the last frame rendered is exact
      if (Math.abs(h - s.hover) < 0.003) s.hover = h;
      if (Math.abs(fo - s.focus) < 0.003) s.focus = fo;
      if (Math.abs(s.target - s.alpha) < 0.003) s.alpha = s.target;
      if (Math.abs(s.loadT - s.loaded) < 0.003) s.loaded = s.loadT;
      const u = s.mat.uniforms;
      u.uAlpha.value = s.alpha; u.uHover.value = s.hover; u.uFocus.value = s.focus; u.uLoaded.value = s.loaded;
      if (s.target !== s.alpha || h !== s.hover || fo !== s.focus || s.loadT !== s.loaded) moving = true;
    }
    if (moving || dirty) {
      dirty = false;
      renderer.render(scene, camera);
      hud();
    }
    if (moving) raf = requestAnimationFrame(frame);
  }
  function kick() { dirty = true; if (!raf && active && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  const ro = new ResizeObserver(() => { layout(); kick(); });
  ro.observe(el);
  applyTheme();
  layout();
  pos.x = tgt.x = cw * 2; pos.y = tgt.y = ch * 1.2;
  ORB.visibilityGate(el, (v) => { visible = v; kick(); });
  const onTheme = () => { applyTheme(); kick(); };
  window.addEventListener('orb:theme', onTheme);

  return {
    setActive(on) { active = on; if (on) { layout(); kick(); } },
    setFilter(slug, jump = false) {
      slots.forEach((s) => { s.target = slug === 'all' || s.it.album === slug ? 1 : 0; });
      if (hoverSlot && hoverSlot.target < 0.5) setHover(null);
      if (slug !== 'all') {
        // glide (or jump, on first load) to the nearest matching plane so a filter never leaves the view empty
        placeSlots();
        const s = nearestCentre();
        if (s) {
          tgt.x = pos.x + s.x; tgt.y = pos.y + s.y;
          if (jump) {
            pos.x = tgt.x; pos.y = tgt.y;
            slots.forEach((k) => { k.alpha = k.target; });
            placeSlots();
          }
        }
      }
      kick();
    },
    getRect(idx) {
      let best: Slot | null = null, bd = Infinity;
      for (const s of slots) {
        if (s.idx !== idx) continue;
        const d = s.x * s.x + s.y * s.y;
        if (d < bd && Math.abs(s.x) < W / 2 + s.w / 2 && Math.abs(s.y) < H / 2 + s.h / 2) { bd = d; best = s; }
      }
      return best ? rectOf(best) : null;
    },
    destroy() {
      active = false; ro.disconnect(); window.removeEventListener('orb:theme', onTheme);
      tex.forEach((e) => e.tex?.dispose());
      slots.forEach((s) => s.mat.dispose());
      geo.dispose(); blank.dispose(); renderer.dispose();
    },
  };
}
