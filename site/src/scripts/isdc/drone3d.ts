/* Procedural Three.js quadcopter (ported from prototypes/c-orbital/js/drone3d.js).
   A studio render on paper: pale matte materials, navy edge lines, soft ground shadow; the dark theme
   swaps to navy materials with cream lines. Scroll progress p (0..1) drives orbit -> explode -> callouts.
   Renders on demand only (no idle loop) and pauses off-screen or when the tab is hidden.
   THREE is passed in by the caller, which loads it with a dynamic import('three'). */
import type * as T from 'three';
import { ORB } from '@/scripts/runtime';
import type { PartItem } from './parts';

type Three = typeof import('three');

export interface DroneOptions {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  labelsEl: HTMLElement;
  linesEl: SVGSVGElement;
  items: PartItem[];
  labelAlpha: (p: number, i: number) => number;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Theme palettes: [light, dark] */
const PAL = {
  body: [0xF4F2EC, 0x2A2866], lid: [0xFBFAF6, 0x323075], panel: [0xFFFFFF, 0x3A387F], hole: [0x23215A, 0x0C0B24],
  motor: [0xB9BACB, 0x1A1946], bell: [0xD3D4DE, 0x23215A], metal: [0xE6E7EE, 0x8E8CBF], arm: [0x8F91A6, 0x121133],
  prop: [0xE9E9EE, 0x3E3C86], board: [0xDCDDE6, 0x1A1946], line: [0x23215A, 0xF6EBD9],
} as const;
const SHADOW = [0.22, 0.55];
type MatKey = Exclude<keyof typeof PAL, 'line'>;

interface Label { it: PartItem; el: HTMLDivElement; line: SVGPolylineElement; dot: SVGCircleElement; obj: T.Object3D; w: number; h: number; alpha: number; x: number; y: number; by: number; side: number }

export function initDrone(THREE: Three, { host, canvas, labelsEl, linesEl, items, labelAlpha }: DroneOptions) {
  function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  function labelTexture(text: string, sub: string, bg: string, fg: string) {
    return canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(16, 16, w - 32, h - 32);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '500 56px "DM Mono", Consolas, monospace'; g.fillText(text, w / 2, h / 2 - 26);
      g.font = '400 36px "DM Mono", Consolas, monospace'; g.globalAlpha = 0.75; g.fillText(sub, w / 2, h / 2 + 36);
    });
  }
  /* Fuselage plan outline (x, z): chamfered body with a notched waist, as in the CAD */
  const outlinePts = (W: number, w: number, L: number, c: number) =>
    [[-W + c, L], [W - c, L], [W, L - c], [W, 0.62], [w, 0.42], [w, -0.42], [W, -0.62], [W, -L + c], [W - c, -L],
      [-W + c, -L], [-W, -L + c], [-W, -0.62], [-w, -0.42], [-w, 0.42], [-W, 0.62], [-W, L - c]].map(([x, z]) => new THREE.Vector2(x, z));
  function extrudeY(shape: T.Shape, depth: number, bevel: number) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);
    return g;
  }
  function roundedRect(w: number, d: number, r: number) {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(ORB.dprCap());
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9d4c8, 1.6); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 9, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xEEF0F8, 0.6); fill.position.set(-6, 3, 4); scene.add(fill);

  const mats = {} as Record<MatKey, T.MeshStandardMaterial>;
  const mat = (k: MatKey, extra: T.MeshStandardMaterialParameters = {}) =>
    (mats[k] = new THREE.MeshStandardMaterial({ color: PAL[k][0], roughness: 0.75, metalness: 0, ...extra }));
  mat('body'); mat('lid'); mat('panel'); mat('hole', { roughness: 0.9 }); mat('motor', { roughness: 0.5, metalness: 0.2 });
  mat('bell', { roughness: 0.45, metalness: 0.25 }); mat('metal', { roughness: 0.35, metalness: 0.4 }); mat('arm', { roughness: 0.4, metalness: 0.15 });
  mat('prop', { side: THREE.DoubleSide, roughness: 0.6 }); mat('board', { roughness: 0.7 });
  const lineMat = new THREE.LineBasicMaterial({ color: PAL.line[0], transparent: true, opacity: 0.85 });

  const drone = new THREE.Group(); scene.add(drone);
  /* every mesh gets hairline edges for the blueprint look */
  function M(geo: T.BufferGeometry, m: T.Material, parent: T.Object3D | null, edges = true) {
    const mesh = new THREE.Mesh(geo, m);
    if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), lineMat));
    if (parent) parent.add(mesh);
    return mesh;
  }

  /* ---------- Fuselage ---------- */
  const W = 0.84, w = 0.64, L = 1.5, c = 0.22, H = 0.46;
  const fus = new THREE.Group(); drone.add(fus);
  const outer = new THREE.Shape(outlinePts(W, w, L, c));
  outer.holes.push(new THREE.Path(outlinePts(W - 0.07, w - 0.07, L - 0.07, c - 0.03).reverse()));
  M(extrudeY(outer, H, 0.025), mats.body, fus);
  M(extrudeY(new THREE.Shape(outlinePts(W, w, L, c)), 0.05, 0.02), mats.body, fus, false);
  const port = M(new THREE.BoxGeometry(0.03, 0.1, 0.32), mats.hole, fus, false); port.position.set(-W - 0.02, 0.22, 0.95);

  const lid = new THREE.Group(); lid.position.y = H + 0.055; const lidBase = lid.position.y; fus.add(lid);
  M(extrudeY(new THREE.Shape(outlinePts(W - 0.01, w - 0.01, L - 0.01, c)), 0.05, 0.015), mats.lid, lid);
  const panel = M(new THREE.BoxGeometry(0.62, 0.02, 1.25), mats.panel, lid); panel.position.y = 0.09;
  const holeG = new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16);
  [[-0.52, 1.18], [-0.24, 1.18], [0.52, 1.18], [0.24, 1.18], [-0.52, -1.18], [-0.24, -1.18], [0.52, -1.18], [0.24, -1.18], [0.52, 0.32], [-0.52, -0.32]]
    .forEach(([x, z]) => { const h = M(holeG, mats.hole, lid, false); h.position.set(x, 0.083, z); });

  /* Avionics stack, revealed when the lid lifts */
  const stack = new THREE.Group(); fus.add(stack);
  function labelled(sx: number, sy: number, sz: number, text: string, sub: string, dark: boolean) {
    const side = new THREE.MeshStandardMaterial({ color: dark ? 0x23215A : 0xF6F4EE, roughness: 0.7 });
    const top = new THREE.MeshStandardMaterial({ map: labelTexture(text, sub, dark ? '#23215A' : '#FBF7EF', dark ? '#F6EBD9' : '#23215A'), roughness: 0.7 });
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const m = new THREE.Mesh(geo, [side, side, top, side, side, side]);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat));
    return m;
  }
  const batt = labelled(1.2, 0.17, 0.46, '4S LiPo', '2200 mAh', true); batt.position.set(0, 0.16, 0); batt.rotation.y = Math.PI / 2;
  const esc = labelled(0.62, 0.04, 0.62, 'ESC 4-in-1', '50 A', false); esc.position.set(0, 0.27, 0.42);
  const fc = labelled(0.38, 0.1, 0.44, 'PIXHAWK', '6C MINI', false); fc.position.set(0, 0.34, 0.42);
  const rxA = labelled(0.2, 0.06, 0.28, 'RX-A', 'DBR4', true); rxA.position.set(-0.2, 0.28, -0.82);
  const rxB = labelled(0.2, 0.06, 0.28, 'RX-B', 'RP1', true); rxB.position.set(0.2, 0.28, -0.82);
  const board = M(new THREE.BoxGeometry(0.66, 0.02, 0.66), mats.board, null); board.position.set(0, 0.25, 0.42);
  const base = new Map<T.Object3D, T.Vector3>();
  [batt, esc, fc, rxA, rxB, board].forEach((m) => { base.set(m, m.position.clone()); stack.add(m); });
  const b0 = (m: T.Object3D) => base.get(m)!;

  /* ---------- Arms, pods, motors, props ---------- */
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  const armLen = 1.75, motorX = 1.72;
  const tubeG = new THREE.CylinderGeometry(0.075, 0.075, armLen, 20, 1, true); tubeG.rotateZ(Math.PI / 2);
  const collarG = new THREE.CylinderGeometry(0.11, 0.11, 0.22, 24); collarG.rotateZ(Math.PI / 2);
  const podShape = roundedRect(0.62, 0.52, 0.14);
  podShape.holes.push(new THREE.Path().absarc(0, 0, 0.13, 0, Math.PI * 2, true));
  const podG = extrudeY(podShape, 0.56, 0.03);
  const statorG = new THREE.CylinderGeometry(0.2, 0.2, 0.07, 32);
  const bellG = new THREE.CylinderGeometry(0.215, 0.215, 0.2, 32);
  const capG = new THREE.CylinderGeometry(0.16, 0.18, 0.03, 32);
  const shaftG = new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12);
  const hubG = new THREE.CylinderGeometry(0.065, 0.065, 0.07, 20);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.04, -0.045);
  bladeShape.bezierCurveTo(0.35, -0.12, 0.8, -0.075, 1.17, -0.03);
  bladeShape.quadraticCurveTo(1.23, 0, 1.17, 0.035);
  bladeShape.bezierCurveTo(0.8, 0.06, 0.35, 0.115, 0.04, 0.05);
  bladeShape.closePath();
  const bladeG = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.016, bevelEnabled: false, curveSegments: 16 }); bladeG.rotateX(-Math.PI / 2);

  const yAxis = new THREE.Vector3(0, 1, 0);
  const arms = corners.map(([sx, sz], i) => {
    const dir = new THREE.Vector3(sx, 0, sz).normalize();
    const corner = new THREE.Vector3(sx * (W - c / 2), 0.2, sz * (L - c / 2));
    const g = new THREE.Group(); g.position.copy(corner); g.rotation.y = Math.atan2(-dir.z, dir.x); drone.add(g);
    const collar = M(collarG, mats.body, fus); collar.position.set(0.05, 0, 0);
    collar.position.applyAxisAngle(yAxis, g.rotation.y).add(corner); collar.rotation.y = g.rotation.y;
    const tube = M(tubeG, mats.arm, g); tube.position.x = -0.15 + armLen / 2;
    const pod = new THREE.Group(); pod.position.set(motorX, 0, 0); g.add(pod);
    const podMesh = M(podG, mats.body, pod); podMesh.position.y = -0.47;
    const motor = new THREE.Group(); motor.position.set(motorX, 0.12, 0); g.add(motor);
    M(statorG, mats.motor, motor).position.y = 0.035;
    M(bellG, mats.bell, motor).position.y = 0.17;
    M(capG, mats.metal, motor).position.y = 0.285;
    M(shaftG, mats.metal, motor, false).position.y = 0.34;
    const prop = new THREE.Group(); prop.position.set(motorX, 0.47, 0); g.add(prop);
    const spinner = new THREE.Group(); prop.add(spinner);
    M(hubG, mats.motor, spinner);
    const dirSpin = i % 2 ? -1 : 1;
    for (let b = 0; b < 2; b++) {
      const holder = new THREE.Group(); holder.rotation.y = b * Math.PI; spinner.add(holder);
      const blade = M(bladeG, mats.prop, holder); blade.rotation.x = 0.2 * dirSpin; blade.position.y = -0.01;
    }
    spinner.rotation.y = i * 0.8;
    return { g, dir, corner, pod, motor, prop, spinner, dirSpin, podBase: pod.position.y, motorBase: motor.position.y, propBase: prop.position.y };
  });

  /* soft ground shadow (navy-tinted on paper) */
  const shadowTex = canvasTex(128, 128, (g, w2, h2) => {
    const gr = g.createRadialGradient(w2 / 2, h2 / 2, 0, w2 / 2, h2 / 2, w2 / 2);
    gr.addColorStop(0, 'rgba(18,17,51,1)'); gr.addColorStop(1, 'rgba(18,17,51,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w2, h2);
  });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: SHADOW[0] });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), shadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.29; scene.add(shadow);
  /* hairline ground ring: a drafting-table reference circle */
  const ringGeo = new THREE.RingGeometry(3.2, 3.215, 128); ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: PAL.line[0], transparent: true, opacity: 0.25, depthWrite: false });
  const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.y = -0.285; scene.add(ring);

  let shadowBase = SHADOW[0];
  function applyTheme() {
    const k = document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0;
    (Object.keys(mats) as MatKey[]).forEach((n) => mats[n].color.setHex(PAL[n][k]));
    lineMat.color.setHex(PAL.line[k]); ringMat.color.setHex(PAL.line[k]);
    shadowBase = SHADOW[k];
    hemi.intensity = k ? 1.1 : 1.6; key.intensity = k ? 1.3 : 1.6;
  }
  applyTheme();

  /* ---------- Callout anchors (attached to moving parts so labels track them) ---------- */
  const anchor = (parent: T.Object3D, x: number, y: number, z: number) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  const anchors: Record<string, T.Object3D> = {
    prop: anchor(arms[1].prop, 0.75, 0.02, 0), motor: anchor(arms[0].motor, 0, 0.17, 0), arm: anchor(arms[2].g, 0.85, 0, 0),
    fuselage: anchor(fus, w, 0.22, -0.2), lid: anchor(lid, 0, 0.1, 0.45), port: anchor(fus, -W - 0.02, 0.22, 0.95),
    pod: anchor(arms[0].pod, 0, -0.42, 0), fc: anchor(fc, 0, 0.05, 0), esc: anchor(esc, 0.31, 0, -0.2),
    rx: anchor(rxB, 0, 0.03, 0), batt: anchor(batt, 0, 0.09, -0.4),
  };

  /* ---------- Label DOM ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const labels: Label[] = items.filter((it) => anchors[it.id]).map((it, i) => {
    const el = document.createElement('div');
    el.className = 'lbl3d' + (it.avx ? ' avx' : '');
    el.innerHTML = `<b><i>${String(i + 1).padStart(2, '0')}</i><em>${ORB.esc(it.title)}</em></b><span>${ORB.esc(it.text)}</span>` +
      (it.dim ? `<small>${ORB.esc(it.dim)}</small>` : '');
    labelsEl.appendChild(el);
    const line = document.createElementNS(NS, 'polyline');
    const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '3');
    linesEl.appendChild(line); linesEl.appendChild(dot);
    return { it, el, line, dot, obj: anchors[it.id], w: 0, h: 0, alpha: 0, x: 0, y: 0, by: 0, side: 1 };
  });

  /* ---------- Layout / camera ---------- */
  let mini = false, Wpx = 1, Hpx = 1, progress = 0, dirty = true, visible = true;
  let bounds = { minX: 0, maxX: 0, top: 0, bottom: 0 };
  function resize() {
    Wpx = host.clientWidth; Hpx = host.clientHeight;
    renderer.setSize(Wpx, Hpx, false);
    camera.aspect = Wpx / Hpx; camera.updateProjectionMatrix();
    const wide = Wpx > 900;
    bounds = wide ? { minX: 24, maxX: Wpx - 24, top: 170, bottom: Hpx - 110 } : { minX: 8, maxX: Wpx - 8, top: 150, bottom: Hpx - 90 };
    mini = !wide;
    labels.forEach((l) => { l.el.classList.toggle('mini', mini); l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
    if (mini) camera.setViewOffset(Wpx, Hpx, 0, Hpx * 0.06, Wpx, Hpx); else camera.clearViewOffset();
    dirty = true; schedule();
  }
  const v = new THREE.Vector3(), box = new THREE.Box3();

  function update(p: number) {
    const e = ss(0.22, 0.66, p);
    lid.position.y = lidBase + 1.55 * e;
    batt.position.y = b0(batt).y + 0.22 * e;
    board.position.y = b0(board).y + 0.55 * e;
    esc.position.y = b0(esc).y + 0.55 * e;
    fc.position.y = b0(fc).y + 0.92 * e;
    rxA.position.set(b0(rxA).x - 0.18 * e, b0(rxA).y + 0.75 * e, b0(rxA).z);
    rxB.position.set(b0(rxB).x + 0.18 * e, b0(rxB).y + 0.75 * e, b0(rxB).z);
    arms.forEach((a) => {
      a.g.position.copy(a.corner).addScaledVector(a.dir, 0.6 * e);
      a.pod.position.y = a.podBase - 0.42 * e;
      a.motor.position.y = a.motorBase + 0.22 * e;
      a.prop.position.y = a.propBase + 0.85 * e;
      a.spinner.rotation.y = p * Math.PI * 6 * a.dirSpin;
    });
    shadowMat.opacity = shadowBase * (1 - 0.45 * e);
    const az = -0.8 + p * 2.3, el = 0.34 + 0.34 * ss(0.15, 0.7, p);
    const vf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = Wpx > 900 ? 4.2 : 4.5;
    const r = Math.max(halfW / (vf * camera.aspect * (Wpx > 900 ? 0.55 : 1)), 2.6 / vf) * (1 + 0.16 * e);
    const ty = 0.25 + 0.3 * e;
    camera.position.set(r * Math.sin(az) * Math.cos(el), ty + r * Math.sin(el), r * Math.cos(az) * Math.cos(el));
    camera.lookAt(0, ty, 0);
  }

  function layoutLabels(p: number) {
    const shown: Label[] = [];
    labels.forEach((l, i) => {
      const a = labelAlpha(p, i); l.alpha = a;
      if (a <= 0.001) { l.el.style.opacity = '0'; l.line.style.opacity = '0'; l.dot.style.opacity = '0'; return; }
      l.obj.getWorldPosition(v); v.project(camera);
      l.x = ((v.x + 1) / 2) * Wpx; l.y = ((1 - v.y) / 2) * Hpx; l.by = l.y - l.h / 2;
      shown.push(l);
    });
    if (!shown.length) return;
    if (mini) { // phones: numbered tags on the parts; names live in the parts list
      shown.forEach((l) => {
        l.el.style.transform = `translate3d(${(l.x + 6).toFixed(1)}px, ${(l.y - l.h - 4).toFixed(1)}px, 0)`;
        l.el.style.opacity = String(l.alpha);
        l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        l.dot.style.opacity = String(l.alpha); l.line.style.opacity = '0';
      });
      return;
    }
    shown.sort((a, b) => a.x - b.x);
    const half = Math.ceil(shown.length / 2);
    const left = shown.slice(0, half), right = shown.slice(half);
    left.forEach((l) => { l.side = -1; }); right.forEach((l) => { l.side = 1; });
    box.setFromObject(drone);
    let minAX = Infinity, maxAX = -Infinity;
    for (let k = 0; k < 8; k++) {
      v.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(camera);
      const sx = ((v.x + 1) / 2) * Wpx; minAX = Math.min(minAX, sx); maxAX = Math.max(maxAX, sx);
    }
    const shrink = (maxAX - minAX) * 0.04; minAX += shrink; maxAX -= shrink;
    const off = 48, gap = 8;
    [left, right].forEach((col) => {
      col.sort((a, b) => a.by - b.by);
      for (let k = 0; k < col.length; k++) { const prev = col[k - 1]; col[k].by = Math.max(col[k].by, bounds.top, prev ? prev.by + prev.h + gap : bounds.top); }
      for (let k = col.length - 1; k >= 0; k--) { const next = col[k + 1]; col[k].by = Math.min(col[k].by, (next ? next.by - gap : bounds.bottom) - col[k].h); }
      col.forEach((l) => {
        let bx = l.side > 0 ? maxAX + off : minAX - off - l.w;
        bx = clamp(bx, bounds.minX, bounds.maxX - l.w);
        l.el.style.transform = `translate3d(${bx.toFixed(1)}px, ${l.by.toFixed(1)}px, 0)`;
        l.el.style.opacity = String(l.alpha);
        // drafting leader: diagonal from the part, then a short horizontal shelf into the label
        const lx = l.side > 0 ? bx : bx + l.w, ly = l.by + 9, kx = lx - l.side * 18;
        l.line.setAttribute('points', `${l.x.toFixed(1)},${l.y.toFixed(1)} ${kx.toFixed(1)},${ly.toFixed(1)} ${lx.toFixed(1)},${ly.toFixed(1)}`);
        l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        l.line.style.opacity = String(l.alpha); l.dot.style.opacity = String(l.alpha);
      });
    });
  }

  let raf = 0;
  function schedule() { if (!raf) raf = requestAnimationFrame(draw); }
  function draw() {
    raf = 0;
    if (!visible || !dirty) return;
    dirty = false;
    update(progress); renderer.render(scene, camera); layoutLabels(progress);
  }

  new ResizeObserver(resize).observe(host);
  resize();
  ORB.visibilityGate(host, (vis) => { visible = vis; if (vis) { dirty = true; schedule(); } });
  window.addEventListener('orb:theme', () => { applyTheme(); dirty = true; schedule(); });
  if (document.fonts?.ready) document.fonts.ready.then(() => resize());

  return {
    setProgress(p: number) { progress = p; dirty = true; schedule(); },
    dispose() { renderer.dispose(); },
  };
}
