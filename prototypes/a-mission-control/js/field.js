/* "Survey Field": WebGL infinite, wrapping, draggable canvas of photo planes */
import * as THREE from '../../shared/vendor/three.module.min.js';

const COLS = 8, ROWS = 5;

const VERT = /* glsl */`
uniform vec2 uVel; uniform vec2 uView;
varying vec2 vUv; varying float vDepth;
void main(){
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  float speed = clamp(length(uVel) / 40.0, 0.0, 1.0);
  vec2 n = w.xy / uView;                    // -0.5..0.5 across the viewport
  float bulge = dot(n, n);
  w.z -= bulge * 420.0 * speed;              // field curves away from the centre while moving
  w.xy -= uVel * (0.6 + 0.4 * sin(uv.y * 3.14159)) * 0.35; // trailing bend in the drag direction
  vDepth = bulge * speed;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */`
uniform sampler2D uMap; uniform float uAlpha; uniform float uHover; uniform float uVideo; uniform float uLight; uniform vec2 uSize;
varying vec2 vUv; varying float vDepth;
void main(){
  vec4 c = texture2D(uMap, vUv);
  float g = dot(c.rgb, vec3(.299,.587,.114));
  float dim = 1.0 - uAlpha;
  c.rgb = mix(c.rgb, vec3(g), clamp(dim * 1.4, 0.0, 1.0));
  c.rgb *= 1.0 - vDepth * 0.6;
  // hover: thin accent frame (in pixels)
  vec2 px = vUv * uSize;
  float edge = min(min(px.x, uSize.x - px.x), min(px.y, uSize.y - px.y));
  float frame = (1.0 - smoothstep(1.5, 3.0, edge)) * uHover;
  c.rgb = mix(c.rgb, vec3(.824,.341,.165), frame);
  // video badge
  if (uVideo > 0.5) {
    vec2 p = (vUv - .5) * uSize;
    float r = length(p);
    float disc = 1.0 - smoothstep(26.0, 27.5, r);
    c.rgb = mix(c.rgb, vec3(.03,.02,.1), disc * .7);
    float ring = (1.0 - smoothstep(0.8, 1.6, abs(r - 27.0)));
    c.rgb = mix(c.rgb, vec3(.96,.92,.85), ring * .8);
    vec2 q = p + vec2(4.0, 0.0);
    float tri = step(-9.0, q.x) * step(q.x, 12.0) * step(abs(q.y), (12.0 - q.x) * 0.55);
    c.rgb = mix(c.rgb, vec3(.96,.92,.85), tri);
  }
  float a = mix(1.0, 0.14, dim);
  gl_FragColor = vec4(c.rgb, a);
}`;

export function initField({ el, items, base, onOpen }) {
  const canvas = el.querySelector('.field-canvas');
  const focusEl = el.querySelector('.field-focus');
  const hudSector = el.querySelector('.fh-sector');
  const hudXY = el.querySelector('.fh-xy');
  const hudCap = el.querySelector('.fh-cap');
  const map = el.querySelector('.fh-map canvas');
  const mctx = map.getContext('2d');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(window.MC.dprCap());
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 5000);
  const loader = new THREE.TextureLoader();
  const geo = new THREE.PlaneGeometry(1, 1, 16, 16);

  let W = 1, H = 1, cw = 300, ch = 360, totalW = 1, totalH = 1;
  const slots = [];
  for (let k = 0; k < COLS * ROWS; k++) {
    const idx = k % items.length;
    const it = items[idx];
    const tex = loader.load(it.lqip);
    // textures stay in raw sRGB (no decode) and the shader writes them straight out
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true,
      uniforms: {
        uMap: { value: tex }, uAlpha: { value: 1 }, uHover: { value: 0 }, uVideo: { value: it.type === 'video' ? 1 : 0 },
        uVel: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2(1, 1) }, uSize: { value: new THREE.Vector2(1, 1) }, uLight: { value: 0 }
      }
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    // deterministic jitter so the field reads as a survey grid, not a spreadsheet
    const jx = Math.sin(k * 12.9898) * 0.5, jy = Math.cos(k * 78.233) * 0.5;
    slots.push({ k, idx, it, mesh, mat, col: k % COLS, row: Math.floor(k / COLS), jx, jy, hi: false, alpha: 1, target: 1, hover: 0, w: 1, h: 1, x: 0, y: 0 });
  }

  function layout() {
    W = el.clientWidth; H = el.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.z = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); // 1 unit = 1 css px at z=0
    camera.updateProjectionMatrix();
    cw = Math.max(W < 700 ? 190 : 250, W / 6.4);
    ch = cw * 1.18;
    totalW = cw * COLS; totalH = ch * ROWS;
    slots.forEach((s) => {
      const aspect = s.it.w / s.it.h;
      const bw = cw * 0.8, bh = ch * 0.74;
      if (aspect > bw / bh) { s.w = bw; s.h = bw / aspect; } else { s.h = bh; s.w = bh * aspect; }
      s.bx = s.col * cw + s.jx * cw * 0.1;
      s.by = s.row * ch + (s.col % 2) * ch * 0.5 + s.jy * ch * 0.08;
      s.mat.uniforms.uView.value.set(W, H);
      s.mat.uniforms.uSize.value.set(s.w, s.h);
    });
    dirty = true;
  }

  /* ---------- motion state ---------- */
  const pos = { x: totalW / 2, y: 0 }, tgt = { x: 0, y: 0 }, vel = { x: 0, y: 0 };
  let dirty = true, active = false, visible = true, raf = 0, filter = 'all';
  const wrap = (v, t) => ((v % t) + t) % t;

  function placeSlots() {
    slots.forEach((s) => {
      s.x = wrap(s.bx - pos.x + totalW / 2, totalW) - totalW / 2;
      s.y = wrap(s.by - pos.y + totalH / 2, totalH) - totalH / 2;
      const speed = Math.min(1, Math.hypot(vel.x, vel.y) / 60);
      const sc = 1 - speed * 0.06 + s.hover * 0.03;
      s.mesh.position.set(s.x, -s.y, 0);
      s.mesh.scale.set(s.w * sc, s.h * sc, 1);
      s.mat.uniforms.uVel.value.set(-vel.x, vel.y);
      // upgrade to the 800px image the first time a tile is near the viewport
      if (!s.hi && Math.abs(s.x) < W * 0.75 + cw && Math.abs(s.y) < H * 0.75 + ch) {
        s.hi = true;
        loader.load(base + s.it.src800, (t) => { const old = s.mat.uniforms.uMap.value; s.mat.uniforms.uMap.value = t; old.dispose(); kick(); });
      }
    });
  }

  function hud() {
    const sx = Math.round(pos.x / cw), sy = Math.round(pos.y / ch);
    const f = (n, a, b) => (n >= 0 ? a : b) + String(Math.abs(n)).padStart(2, '0');
    hudSector.textContent = `SECTOR ${f(sx, 'E', 'W')} · ${f(-sy, 'N', 'S')}`;
    const g = (n) => (n >= 0 ? '+' : '−') + String(Math.abs(Math.round(n))).padStart(4, '0');
    hudXY.textContent = `X ${g(pos.x)} · Y ${g(-pos.y)}`;
    // minimap
    const mw = map.width, mh = map.height, kx = mw / totalW, ky = mh / totalH;
    const light = document.documentElement.dataset.theme === 'light';
    mctx.clearRect(0, 0, mw, mh);
    slots.forEach((s) => {
      mctx.fillStyle = s.target > 0.5 ? (light ? 'rgba(168,64,28,.85)' : 'rgba(234,150,112,.9)') : (light ? 'rgba(35,33,90,.18)' : 'rgba(246,235,217,.18)');
      const x = wrap(s.bx, totalW) * kx, y = wrap(s.by, totalH) * ky;
      mctx.fillRect(x - s.w * kx / 2, y - s.h * ky / 2, s.w * kx, s.h * ky);
    });
    mctx.strokeStyle = light ? '#23215A' : '#F6EBD9'; mctx.lineWidth = 1.5;
    const vx = wrap(pos.x - W / 2 + totalW, totalW) * kx, vy = wrap(pos.y - H / 2 + totalH, totalH) * ky;
    for (const ox of [0, -mw]) for (const oy of [0, -mh]) mctx.strokeRect(vx + ox, vy + oy, W * kx, H * ky);
  }

  /* ---------- input ---------- */
  let drag = null, hoverSlot = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(cx, cy) {
    const r = el.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(slots.filter((s) => s.target > 0.5).map((s) => s.mesh))[0];
    return hit ? slots.find((s) => s.mesh === hit.object) : null;
  }
  function setHover(s) {
    if (s === hoverSlot) return;
    hoverSlot = s;
    el.classList.toggle('is-hover', !!s);
    hudCap.textContent = s ? `${s.it.caption}${s.it.type === 'video' ? ' · video placeholder' : ''}` : '';
    dirty = true;
  }
  focusEl.addEventListener('pointerdown', (e) => {
    focusEl.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: 0, vx: 0, vy: 0 };
    vel.x = vel.y = 0;
    el.classList.add('is-dragging');
  });
  focusEl.addEventListener('pointermove', (e) => {
    if (!drag) { if (e.pointerType === 'mouse') setHover(pick(e.clientX, e.clientY)); return; }
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
    drag.lx = e.clientX; drag.ly = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    tgt.x -= dx; tgt.y -= dy;
    drag.vx = drag.vx * 0.6 + dx * 0.4; drag.vy = drag.vy * 0.6 + dy * 0.4;
    kick();
  });
  const up = (e) => {
    if (!drag) return;
    el.classList.remove('is-dragging');
    if (drag.moved < 6) {
      const s = pick(e.clientX, e.clientY);
      if (s) onOpen(s.idx, rectOf(s));
    } else {
      inertia.x = -drag.vx; inertia.y = -drag.vy; // fling
    }
    drag = null;
  };
  focusEl.addEventListener('pointerup', up);
  focusEl.addEventListener('pointercancel', up);
  focusEl.addEventListener('pointerleave', () => { if (!drag) setHover(null); });
  focusEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : 1;
    tgt.x += (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k;
    tgt.y += (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k;
    kick();
  }, { passive: false });
  focusEl.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? cw * 2 : cw * 0.75;
    const m = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -ch * 0.75], ArrowDown: [0, ch * 0.75] }[e.key];
    if (m) { e.preventDefault(); tgt.x += m[0]; tgt.y += m[1]; kick(); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const s = nearestCentre();
      if (s) onOpen(s.idx, rectOf(s));
    }
  });
  const inertia = { x: 0, y: 0 };

  function nearestCentre() {
    let best = null, bd = Infinity;
    slots.forEach((s) => { if (s.target < 0.5) return; const d = s.x * s.x + s.y * s.y; if (d < bd) { bd = d; best = s; } });
    return best;
  }
  function rectOf(s) {
    const r = el.getBoundingClientRect();
    return new DOMRect(r.left + W / 2 + s.x - s.w / 2, r.top + H / 2 + s.y - s.h / 2, s.w, s.h);
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  function frame(now) {
    raf = 0;
    if (!active || !visible) return;
    const dt = Math.min(2.5, (now - last) / 16.67); last = now;
    tgt.x += inertia.x * dt; tgt.y += inertia.y * dt;
    const decay = Math.pow(0.93, dt); inertia.x *= decay; inertia.y *= decay;
    if (Math.abs(inertia.x) < 0.02) inertia.x = 0; if (Math.abs(inertia.y) < 0.02) inertia.y = 0;
    const ease = 1 - Math.pow(1 - 0.14, dt);
    const nx = pos.x + (tgt.x - pos.x) * ease, ny = pos.y + (tgt.y - pos.y) * ease;
    vel.x = (nx - pos.x) / dt; vel.y = (ny - pos.y) / dt;
    pos.x = nx; pos.y = ny;
    let moving = Math.abs(vel.x) + Math.abs(vel.y) > 0.05 || inertia.x || inertia.y;
    slots.forEach((s) => {
      const h = s === hoverSlot ? 1 : 0;
      s.hover += (h - s.hover) * Math.min(1, 0.2 * dt);
      s.alpha += (s.target - s.alpha) * Math.min(1, 0.12 * dt);
      s.mat.uniforms.uAlpha.value = s.alpha;
      s.mat.uniforms.uHover.value = s.hover;
      if (Math.abs(s.target - s.alpha) > 0.003 || Math.abs(h - s.hover) > 0.003) moving = true;
    });
    if (moving || dirty) {
      dirty = false;
      placeSlots();
      renderer.render(scene, camera);
      hud();
    }
    if (moving) raf = requestAnimationFrame(frame);
  }
  function kick() { dirty = true; if (!raf && active && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  new ResizeObserver(() => { layout(); kick(); }).observe(el);
  layout();
  pos.x = tgt.x = cw * 2; pos.y = tgt.y = ch * 1.2;
  window.MC.visibilityGate(el, (v) => { visible = v; kick(); });
  window.addEventListener('mc:theme', kick);

  return {
    setActive(v) { active = v; if (v) { layout(); kick(); } },
    setFilter(slug) {
      filter = slug;
      slots.forEach((s) => { s.target = slug === 'all' || s.it.album === slug ? 1 : 0; });
      if (hoverSlot && hoverSlot.target < 0.5) setHover(null);
      // glide to the nearest matching tile so a filter never leaves the view empty
      if (slug !== 'all') {
        const s = nearestCentre();
        if (s) { tgt.x += s.x; tgt.y += s.y; }
      }
      kick();
    },
    getRect(idx) {
      let best = null, bd = Infinity;
      slots.forEach((s) => {
        if (s.idx !== idx) return;
        const d = s.x * s.x + s.y * s.y;
        if (d < bd && Math.abs(s.x) < W / 2 + s.w / 2 && Math.abs(s.y) < H / 2 + s.h / 2) { bd = d; best = s; }
      });
      return best ? rectOf(best) : null;
    }
  };
}
