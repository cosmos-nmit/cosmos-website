/* Procedural Three.js model of ASCEND (IRoC-U 2026), in the same studio-render language as the ISDC drone:
   F450-style 450 mm glass-fibre frame with straight arms, 2807 motors and 9-inch props, a Jetson Orin Nano
   stack on top, the RealSense D435i at the front, battery, TF-Luna LiDAR, optical flow and landing contacts
   underneath. Scroll progress p (0..1) drives orbit -> explode -> callouts. Renders on demand only, pauses
   off-screen or when the tab is hidden; the dark theme swaps materials. THREE is passed in by the caller,
   which loads it with a dynamic import('three'). */
import type * as T from 'three';
import { ORB } from '@/scripts/runtime';
import type { AscendPart } from '@/content/seed/iroc';

type Three = typeof import('three');

export interface AscendOptions {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  labelsEl: HTMLElement;
  linesEl: SVGSVGElement;
  items: AscendPart[];
  labelAlpha: (p: number, i: number) => number;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Theme palettes: [light, dark] */
const PAL = {
  plate: [0xEDEBE4, 0x2A2866], arm: [0xF4F2EC, 0x323075], pad: [0xE2E1E8, 0x23215A],
  motor: [0xB9BACB, 0x1A1946], bell: [0xD3D4DE, 0x23215A], metal: [0xE6E7EE, 0x8E8CBF],
  prop: [0xE9E9EE, 0x3E3C86], heat: [0xC9CAD6, 0x1A1946], board: [0xDCDDE6, 0x1A1946],
  standoff: [0xB0B2C2, 0x5E5C9C], line: [0x23215A, 0xF6EBD9],
} as const;
const SHADOW = [0.22, 0.55];
type MatKey = Exclude<keyof typeof PAL, 'line'>;

interface Label { el: HTMLDivElement; line: SVGPolylineElement; dot: SVGCircleElement; obj: T.Object3D; w: number; h: number; alpha: number; x: number; y: number; by: number; side: number }

export function initAscend(THREE: Three, { host, canvas, labelsEl, linesEl, items, labelAlpha }: AscendOptions) {
  function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const labelTexture = (text: string, sub: string, bg: string, fg: string) => canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '500 56px "DM Mono", Consolas, monospace'; g.fillText(text, w / 2, sub ? h / 2 - 26 : h / 2);
    if (sub) { g.font = '400 36px "DM Mono", Consolas, monospace'; g.globalAlpha = 0.75; g.fillText(sub, w / 2, h / 2 + 36); }
  });
  /* D435i front face: three apertures and an emitter on a dark bar */
  const cameraFace = () => canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#1A1946'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#F6EBD9'; g.lineWidth = 3;
    [70, 190, 320, 442].forEach((x, i) => { g.beginPath(); g.arc(x, h / 2, i === 2 ? 18 : 26, 0, Math.PI * 2); g.stroke(); });
    g.fillStyle = '#F6EBD9'; g.font = '500 20px "DM Mono", Consolas, monospace'; g.textAlign = 'center'; g.fillText('D435i', w / 2 + 4, h - 14);
  });
  function extrudeY(shape: T.Shape, depth: number, bevel: number) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 });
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
  mat('plate', { roughness: 0.6 }); mat('arm'); mat('pad'); mat('motor', { roughness: 0.5, metalness: 0.2 });
  mat('bell', { roughness: 0.45, metalness: 0.25 }); mat('metal', { roughness: 0.35, metalness: 0.4 });
  mat('prop', { side: THREE.DoubleSide, roughness: 0.6 }); mat('heat', { roughness: 0.4, metalness: 0.3 });
  mat('board', { roughness: 0.7 }); mat('standoff', { roughness: 0.35, metalness: 0.4 });
  const lineMat = new THREE.LineBasicMaterial({ color: PAL.line[0], transparent: true, opacity: 0.85 });

  const drone = new THREE.Group(); scene.add(drone);
  function M(geo: T.BufferGeometry, m: T.Material | T.Material[], parent: T.Object3D | null, edges = true) {
    const mesh = new THREE.Mesh(geo, m);
    if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), lineMat));
    if (parent) parent.add(mesh);
    return mesh;
  }
  function labelled(sx: number, sy: number, sz: number, text: string, sub: string, dark: boolean, parent: T.Object3D) {
    const side = new THREE.MeshStandardMaterial({ color: dark ? 0x23215A : 0xF6F4EE, roughness: 0.7 });
    const top = new THREE.MeshStandardMaterial({ map: labelTexture(text, sub, dark ? '#23215A' : '#FBF7EF', dark ? '#F6EBD9' : '#23215A'), roughness: 0.7 });
    return M(new THREE.BoxGeometry(sx, sy, sz), [side, side, top, side, side, side], parent);
  }

  /* ---------- Frame: glass-fibre centre plates (F450 style) ---------- */
  const plateShape = () => {
    const s = roundedRect(1.5, 1.5, 0.28);
    s.holes.push(new THREE.Path().absarc(0, 0, 0.18, 0, Math.PI * 2, true));
    return s;
  };
  const bottom = new THREE.Group(); drone.add(bottom);
  M(extrudeY(roundedRect(1.5, 1.5, 0.28), 0.035, 0.008), mats.plate, bottom);
  const top = new THREE.Group(); top.position.y = 0.34; drone.add(top);
  M(extrudeY(plateShape(), 0.035, 0.008), mats.plate, top);
  const topBase = top.position.y;

  /* Avionics between the plates: ESC at the bottom, Pixhawk above it */
  const esc = labelled(0.42, 0.05, 0.42, 'KO45', '4-IN-1 45A', false, drone); esc.position.set(0, 0.09, 0);
  const fc = labelled(0.39, 0.13, 0.53, 'PIXHAWK', '6C MINI', true, drone); fc.position.set(0, 0.2, -0.05);
  const escBase = esc.position.y, fcBase = fc.position.y;

  /* Jetson Orin Nano stack on standoffs above the top plate */
  const jetson = new THREE.Group(); jetson.position.y = 0.37; top.add(jetson);
  const standoffG = new THREE.CylinderGeometry(0.025, 0.025, 0.22, 10);
  [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]].forEach(([x, z]) => { M(standoffG, mats.standoff, jetson, false).position.set(x, 0.11, z); });
  const carrier = labelled(1.0, 0.04, 0.84, 'JETSON', 'ORIN NANO', false, jetson); carrier.position.y = 0.24;
  const heat = M(new THREE.BoxGeometry(0.6, 0.18, 0.56), mats.heat, jetson); heat.position.set(0, 0.35, 0);
  const finG = new THREE.BoxGeometry(0.6, 0.06, 0.02);
  for (let k = 0; k < 9; k++) M(finG, mats.heat, jetson, false).position.set(0, 0.47, -0.24 + k * 0.06);
  const fan = M(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 32), mats.board, jetson); fan.position.set(0, 0.51, 0);
  const jetsonBase = jetson.position.y;

  /* RealSense D435i on a front bracket (front is +z) */
  const cam = new THREE.Group(); cam.position.set(0, 0.5, 0.92); drone.add(cam);
  const camSide = new THREE.MeshStandardMaterial({ color: 0x23215A, roughness: 0.55, metalness: 0.2 });
  const camFront = new THREE.MeshStandardMaterial({ map: cameraFace(), roughness: 0.5 });
  M(new THREE.BoxGeometry(0.9, 0.25, 0.25), [camSide, camSide, camSide, camSide, camFront, camSide], cam);
  const bracket = M(new THREE.BoxGeometry(0.3, 0.16, 0.36), mats.plate, cam); bracket.position.set(0, -0.2, -0.22);
  const camBase = cam.position.clone();

  /* Underside: battery, TF-Luna, optical flow, landing contacts */
  const batt = labelled(0.46, 0.34, 1.3, '4S LiPo', '4200 mAh', true, drone); batt.position.set(0, -0.2, 0);
  batt.rotation.y = 0;
  const strapG = new THREE.BoxGeometry(0.5, 0.36, 0.06);
  [-0.35, 0.35].forEach((z) => { M(strapG, mats.metal, batt, false).position.set(0, 0, z); });
  const lidar = labelled(0.36, 0.14, 0.22, 'TF-LUNA', '', false, drone); lidar.position.set(0, -0.45, 0.42);
  const flow = labelled(0.26, 0.08, 0.26, 'FLOW', '3901', false, drone); flow.position.set(0, -0.43, -0.42);
  const battBase = batt.position.y, lidarBase = lidar.position.y, flowBase = flow.position.y;

  const gear = new THREE.Group(); drone.add(gear);
  const legG = new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10);
  const footG = new THREE.CylinderGeometry(0.17, 0.17, 0.03, 28);
  const legs = [[-0.62, -0.55], [0.62, -0.55], [-0.62, 0.55], [0.62, 0.55]].map(([x, z]) => {
    const leg = M(legG, mats.standoff, gear, false); leg.position.set(x, -0.36, z);
    const foot = M(footG, mats.metal, gear); foot.position.set(x, -0.73, z);
    return foot;
  });

  /* ---------- Arms, motors, props ---------- */
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  const rootR = 0.6, motorR = 2.25, armLen = motorR - rootR;
  const armShape = new THREE.Shape();
  armShape.moveTo(0, -0.2); armShape.lineTo(armLen - 0.1, -0.13); armShape.lineTo(armLen + 0.24, -0.2);
  armShape.lineTo(armLen + 0.24, 0.2); armShape.lineTo(armLen - 0.1, 0.13); armShape.lineTo(0, 0.2); armShape.closePath();
  const armG = extrudeY(armShape, 0.24, 0.015);
  const statorG = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 32);
  const bellG = new THREE.CylinderGeometry(0.18, 0.18, 0.2, 32);
  const capG = new THREE.CylinderGeometry(0.13, 0.15, 0.03, 32);
  const shaftG = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 12);
  const hubG = new THREE.CylinderGeometry(0.06, 0.06, 0.06, 20);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.04, -0.045);
  bladeShape.bezierCurveTo(0.35, -0.12, 0.8, -0.075, 1.17, -0.03);
  bladeShape.quadraticCurveTo(1.23, 0, 1.17, 0.035);
  bladeShape.bezierCurveTo(0.8, 0.06, 0.35, 0.115, 0.04, 0.05);
  bladeShape.closePath();
  const bladeG = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.014, bevelEnabled: false, curveSegments: 16 });
  bladeG.rotateX(-Math.PI / 2); bladeG.scale(0.66, 1, 0.66); // 9-inch prop on a 450 mm frame

  const arms = corners.map(([sx, sz], i) => {
    const dir = new THREE.Vector3(sx, 0, sz).normalize();
    const root = dir.clone().multiplyScalar(rootR).setY(0.06);
    const g = new THREE.Group(); g.position.copy(root); g.rotation.y = Math.atan2(-dir.z, dir.x); drone.add(g);
    M(armG, mats.arm, g);
    const motor = new THREE.Group(); motor.position.set(armLen + 0.04, 0.26, 0); g.add(motor);
    M(statorG, mats.motor, motor).position.y = 0.025;
    M(bellG, mats.bell, motor).position.y = 0.15;
    M(capG, mats.metal, motor).position.y = 0.265;
    M(shaftG, mats.metal, motor, false).position.y = 0.32;
    const prop = new THREE.Group(); prop.position.set(armLen + 0.04, 0.6, 0); g.add(prop);
    const spinner = new THREE.Group(); prop.add(spinner);
    M(hubG, mats.motor, spinner);
    const dirSpin = i % 2 ? -1 : 1;
    for (let b = 0; b < 2; b++) {
      const holder = new THREE.Group(); holder.rotation.y = b * Math.PI; spinner.add(holder);
      const blade = M(bladeG, mats.prop, holder); blade.rotation.x = 0.2 * dirSpin; blade.position.y = -0.01;
    }
    spinner.rotation.y = i * 0.8;
    return { g, dir, root, motor, prop, spinner, dirSpin, motorBase: motor.position.y, propBase: prop.position.y };
  });

  /* soft ground shadow and hairline drafting ring */
  const shadowTex = canvasTex(128, 128, (g, w2, h2) => {
    const gr = g.createRadialGradient(w2 / 2, h2 / 2, 0, w2 / 2, h2 / 2, w2 / 2);
    gr.addColorStop(0, 'rgba(18,17,51,1)'); gr.addColorStop(1, 'rgba(18,17,51,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w2, h2);
  });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: SHADOW[0] });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), shadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.76; scene.add(shadow);
  const ringGeo = new THREE.RingGeometry(3.3, 3.315, 128); ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: PAL.line[0], transparent: true, opacity: 0.25, depthWrite: false });
  const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.y = -0.755; scene.add(ring);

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
    prop: anchor(arms[1].prop, 0.62, 0.02, 0), motor: anchor(arms[0].motor, 0, 0.15, 0), arm: anchor(arms[2].g, 0.9, 0.24, 0),
    frame: anchor(top, 0.62, 0.03, -0.5), jetson: anchor(jetson, 0, 0.52, 0), camera: anchor(cam, 0.3, 0.12, 0.12),
    fc: anchor(fc, 0, 0.07, 0.1), esc: anchor(esc, 0.21, 0, 0.1), batt: anchor(batt, 0.23, 0, -0.3),
    lidar: anchor(lidar, 0, -0.07, 0), flow: anchor(flow, 0, -0.04, 0), gear: anchor(legs[0], 0, 0, 0),
  };

  /* ---------- Label DOM ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const labels: Label[] = items.filter((it) => anchors[it.id]).map((it, i) => {
    const el = document.createElement('div');
    el.className = 'lbl3d' + (it.under ? ' avx' : '');
    el.innerHTML = `<b><i>${String(i + 1).padStart(2, '0')}</i><em>${ORB.esc(it.title)}</em></b><span>${ORB.esc(it.text)}</span>` +
      (it.dim ? `<small>${ORB.esc(it.dim)}</small>` : '');
    labelsEl.appendChild(el);
    const line = document.createElementNS(NS, 'polyline');
    const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '3');
    linesEl.appendChild(line); linesEl.appendChild(dot);
    return { el, line, dot, obj: anchors[it.id], w: 0, h: 0, alpha: 0, x: 0, y: 0, by: 0, side: 1 };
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
    top.position.y = topBase + 0.95 * e;
    jetson.position.y = jetsonBase + 0.55 * e;
    fc.position.y = fcBase + 0.5 * e;
    esc.position.y = escBase + 0.22 * e;
    cam.position.set(camBase.x, camBase.y + 0.35 * e, camBase.z + 0.75 * e);
    batt.position.y = battBase - 0.42 * e;
    lidar.position.y = lidarBase - 1.0 * e;
    flow.position.y = flowBase - 1.0 * e;
    gear.position.y = -0.2 * e;
    arms.forEach((a) => {
      a.g.position.copy(a.root).addScaledVector(a.dir, 0.55 * e);
      a.motor.position.y = a.motorBase + 0.22 * e;
      a.prop.position.y = a.propBase + 0.7 * e;
      a.spinner.rotation.y = p * Math.PI * 6 * a.dirSpin;
    });
    shadowMat.opacity = shadowBase * (1 - 0.45 * e);
    const az = -0.8 + p * 2.3, el = 0.34 + 0.34 * ss(0.15, 0.7, p);
    const vf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = Wpx > 900 ? 4.0 : 4.4;
    const r = Math.max(halfW / (vf * camera.aspect * (Wpx > 900 ? 0.55 : 1)), 2.8 / vf) * (1 + 0.16 * e);
    const ty = 0.2 + 0.25 * e;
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
    if (mini) {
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
