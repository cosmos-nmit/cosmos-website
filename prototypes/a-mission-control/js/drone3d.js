/* Procedural Three.js model of the COSMOS quadcopter (matches drone-cad.webp)
   Scroll progress p (0..1) drives: camera orbit -> explode -> HUD callouts. Renders on demand only. */
import * as THREE from '../../shared/vendor/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function carbonTexture() {
  const t = canvasTex(64, 64, (g, w, h) => {
    const n = 8, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const horiz = (x + y) % 2 === 0;
      const gr = horiz ? g.createLinearGradient(0, y * s, 0, y * s + s) : g.createLinearGradient(x * s, 0, x * s + s, 0);
      gr.addColorStop(0, '#0f0f13'); gr.addColorStop(0.5, '#34343d'); gr.addColorStop(1, '#0f0f13');
      g.fillStyle = gr; g.fillRect(x * s, y * s, s, s);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 14);
  return t;
}

function labelTexture(text, bg, fg, sub) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.globalAlpha = 0.5; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 58px "IBM Plex Mono", Consolas, monospace';
    g.fillText(text, w / 2, sub ? h / 2 - 26 : h / 2);
    if (sub) { g.font = '500 38px "IBM Plex Mono", Consolas, monospace'; g.globalAlpha = 0.8; g.fillText(sub, w / 2, h / 2 + 36); }
  });
}

/* Fuselage outline in plan view (x, z): long chamfered body with a notched waist, like the CAD */
function outlinePts(W, w, L, c) {
  return [[-W + c, L], [W - c, L], [W, L - c], [W, 0.62], [w, 0.42], [w, -0.42], [W, -0.62], [W, -L + c], [W - c, -L],
    [-W + c, -L], [-W, -L + c], [-W, -0.62], [-w, -0.42], [-w, 0.42], [-W, 0.62], [-W, L - c]].map(([x, z]) => new THREE.Vector2(x, z));
}
function extrudeY(shape, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return g;
}
function roundedRect(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function initDrone({ host, canvas, labelsEl, linesEl, items, labelAlpha, onFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(window.MC.dprCap());
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xe6e9ff, 0x2a1a14, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 9, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xD2572A, 2.2); rim.position.set(-7, 3, -6); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x9a98e0, 0.7); fill.position.set(-6, 2, 7); scene.add(fill);

  /* ---------- Materials ---------- */
  const mGrey = new THREE.MeshStandardMaterial({ color: 0xc4c5c9, roughness: 0.62, metalness: 0.05 });
  const mLid = new THREE.MeshStandardMaterial({ color: 0xd6d7da, roughness: 0.55, metalness: 0.05 });
  const mPanel = new THREE.MeshStandardMaterial({ color: 0xe4e5e8, roughness: 0.5 });
  const mHole = new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.9 });
  const mDark = new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.35, metalness: 0.65 });
  const mBell = new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.3, metalness: 0.8 });
  const mSilver = new THREE.MeshStandardMaterial({ color: 0xb9bdc5, roughness: 0.25, metalness: 0.9 });
  const mCarbon = new THREE.MeshStandardMaterial({ map: carbonTexture(), roughness: 0.32, metalness: 0.35 });
  const mProp = new THREE.MeshStandardMaterial({ color: 0x8e9197, roughness: 0.45, metalness: 0.1, side: THREE.DoubleSide });
  const mBoard = new THREE.MeshStandardMaterial({ color: 0x1d1d24, roughness: 0.6 });

  const drone = new THREE.Group();
  scene.add(drone);

  /* ---------- Fuselage: open bay (walls + floor) ---------- */
  const W = 0.84, w = 0.64, L = 1.5, c = 0.22, H = 0.46;
  const fus = new THREE.Group();
  drone.add(fus);
  const outer = new THREE.Shape(outlinePts(W, w, L, c));
  outer.holes.push(new THREE.Path(outlinePts(W - 0.07, w - 0.07, L - 0.07, c - 0.03).reverse()));
  fus.add(new THREE.Mesh(extrudeY(outer, H, 0.025), mGrey));
  fus.add(new THREE.Mesh(extrudeY(new THREE.Shape(outlinePts(W, w, L, c)), 0.05, 0.02), mGrey));
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.32), mHole);
  port.position.set(-W - 0.02, 0.22, 0.95); fus.add(port);

  /* Lid with raised centre panel and screw holes */
  const lid = new THREE.Group();
  lid.position.y = H + 0.055;
  const lidBase = lid.position.y;
  fus.add(lid);
  lid.add(new THREE.Mesh(extrudeY(new THREE.Shape(outlinePts(W - 0.01, w - 0.01, L - 0.01, c)), 0.05, 0.015), mLid));
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 1.25), mPanel);
  panel.position.y = 0.09; lid.add(panel);
  const holeG = new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16);
  [[-0.52, 1.18], [-0.24, 1.18], [0.52, 1.18], [0.24, 1.18], [-0.52, -1.18], [-0.24, -1.18], [0.52, -1.18], [0.24, -1.18], [0.52, 0.32], [-0.52, -0.32]]
    .forEach(([x, z]) => { const h = new THREE.Mesh(holeG, mHole); h.position.set(x, 0.083, z); lid.add(h); });

  /* Avionics stack (revealed when the lid lifts) */
  const stack = new THREE.Group();
  fus.add(stack);
  function labelledBox(sx, sy, sz, color, text, sub, bg, fg) {
    const side = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15 });
    const top = new THREE.MeshStandardMaterial({ map: labelTexture(text, bg, fg, sub), roughness: 0.6 });
    return new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), [side, side, top, side, side, side]);
  }
  const batt = labelledBox(1.2, 0.17, 0.46, 0x23215A, '4S LiPo', '2200 mAh', '#23215A', '#F6EBD9');
  batt.position.set(0, 0.16, 0); batt.rotation.y = Math.PI / 2;
  const esc = labelledBox(0.62, 0.04, 0.62, 0x1d1d24, 'ESC 4-in-1', '50 A', '#1d1d24', '#ABAAD9');
  esc.position.set(0, 0.27, 0.42);
  const fc = labelledBox(0.38, 0.1, 0.44, 0x2b2b33, 'PIXHAWK', '6C MINI', '#2b2b33', '#EA9670');
  fc.position.set(0, 0.34, 0.42);
  const rxA = labelledBox(0.2, 0.06, 0.28, 0x34327A, 'RX-A', 'DBR4', '#34327A', '#F6EBD9');
  rxA.position.set(-0.2, 0.28, -0.82);
  const rxB = labelledBox(0.2, 0.06, 0.28, 0x34327A, 'RX-B', 'RP1', '#34327A', '#F6EBD9');
  rxB.position.set(0.2, 0.28, -0.82);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.02, 0.66), mBoard);
  board.position.set(0, 0.25, 0.42);
  [batt, esc, fc, rxA, rxB].forEach((m) => { m.userData.base = m.position.clone(); stack.add(m); });
  board.userData.base = board.position.clone(); stack.add(board);

  /* ---------- Arms, pods, motors, props ---------- */
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; // FL, FR, BR, BL (+z = front)
  const armLen = 1.75, motorX = 1.72;
  const tubeG = new THREE.CylinderGeometry(0.075, 0.075, armLen, 20, 1, true);
  tubeG.rotateZ(Math.PI / 2);
  const collarG = new THREE.CylinderGeometry(0.11, 0.11, 0.22, 24); collarG.rotateZ(Math.PI / 2);
  const podShape = roundedRect(0.62, 0.52, 0.14);
  podShape.holes.push(new THREE.Path().absarc(0, 0, 0.13, 0, Math.PI * 2, true));
  const podG = extrudeY(podShape, 0.56, 0.03);
  const statorG = new THREE.CylinderGeometry(0.2, 0.2, 0.07, 32);
  const bellG = new THREE.CylinderGeometry(0.215, 0.215, 0.2, 32);
  const capG = new THREE.CylinderGeometry(0.16, 0.18, 0.03, 32);
  const shaftG = new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12);
  const hubG = new THREE.CylinderGeometry(0.065, 0.065, 0.07, 20);
  const nutG = new THREE.CylinderGeometry(0.04, 0.05, 0.06, 6);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.04, -0.045);
  bladeShape.bezierCurveTo(0.35, -0.12, 0.8, -0.075, 1.17, -0.03);
  bladeShape.quadraticCurveTo(1.23, 0, 1.17, 0.035);
  bladeShape.bezierCurveTo(0.8, 0.06, 0.35, 0.115, 0.04, 0.05);
  bladeShape.closePath();
  const bladeG = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 16 });
  bladeG.rotateX(-Math.PI / 2);

  const arms = corners.map(([sx, sz], i) => {
    const dir = new THREE.Vector3(sx, 0, sz).normalize();
    const corner = new THREE.Vector3(sx * (W - c / 2), 0.2, sz * (L - c / 2));
    const g = new THREE.Group();
    g.position.copy(corner);
    g.rotation.y = Math.atan2(-dir.z, dir.x);
    drone.add(g);
    const collar = new THREE.Mesh(collarG, mGrey); collar.position.set(0.05, 0, 0);
    collar.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).add(corner);
    collar.rotation.y = g.rotation.y; fus.add(collar);
    const tube = new THREE.Mesh(tubeG, mCarbon); tube.position.x = -0.15 + armLen / 2; g.add(tube);

    const pod = new THREE.Group(); pod.position.set(motorX, 0, 0); g.add(pod);
    const podMesh = new THREE.Mesh(podG, mGrey); podMesh.position.y = -0.47; pod.add(podMesh);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.26), mHole); slot.position.set(0.335, -0.2, 0); pod.add(slot);

    const motor = new THREE.Group(); motor.position.set(motorX, 0.12, 0); g.add(motor);
    const st = new THREE.Mesh(statorG, mDark); st.position.y = 0.035; motor.add(st);
    const bell = new THREE.Mesh(bellG, mBell); bell.position.y = 0.17; motor.add(bell);
    const cap = new THREE.Mesh(capG, mSilver); cap.position.y = 0.285; motor.add(cap);
    const shaft = new THREE.Mesh(shaftG, mSilver); shaft.position.y = 0.34; motor.add(shaft);

    const prop = new THREE.Group(); prop.position.set(motorX, 0.47, 0); g.add(prop);
    const spinner = new THREE.Group(); prop.add(spinner);
    spinner.add(new THREE.Mesh(hubG, mDark));
    const nut = new THREE.Mesh(nutG, mSilver); nut.position.y = 0.06; spinner.add(nut);
    const dirSpin = i % 2 ? -1 : 1;
    for (let b = 0; b < 2; b++) {
      const holder = new THREE.Group(); holder.rotation.y = b * Math.PI; spinner.add(holder);
      const blade = new THREE.Mesh(bladeG, mProp); blade.rotation.x = 0.2 * dirSpin; blade.position.y = -0.01; holder.add(blade);
    }
    spinner.rotation.y = i * 0.8;
    return { g, dir, corner, pod, motor, prop, spinner, dirSpin, podBase: pod.position.y, motorBase: motor.position.y, propBase: prop.position.y };
  });

  /* soft contact shadow */
  const shadowTex = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.29; scene.add(shadow);

  /* ---------- Callout anchors (attached to moving parts so labels track them) ---------- */
  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  const anchors = {
    prop: anchor(arms[1].prop, 0.75, 0.02, 0),
    motor: anchor(arms[0].motor, 0, 0.17, 0),
    arm: anchor(arms[2].g, 0.85, 0, 0),
    fuselage: anchor(fus, w, 0.22, -0.2),
    lid: anchor(lid, 0, 0.1, 0.45),
    port: anchor(fus, -W - 0.02, 0.22, 0.95),
    pod: anchor(arms[0].pod, 0, -0.42, 0),
    fc: anchor(fc, 0, 0.05, 0),
    esc: anchor(esc, 0.31, 0, -0.2),
    rx: anchor(rxB, 0, 0.03, 0),
    batt: anchor(batt, 0, 0.09, -0.4)
  };

  /* ---------- Label DOM ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const labels = items.map((it, i) => {
    const el = document.createElement('div');
    el.className = 'lbl3d' + (it.avx ? ' avx' : '');
    el.innerHTML = `<b><i>${String(i + 1).padStart(2, '0')}</i><em>${window.MC.esc(it.title)}</em></b><span>${window.MC.esc(it.text)}</span>`;
    labelsEl.appendChild(el);
    const line = document.createElementNS(NS, 'line');
    const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '3');
    linesEl.appendChild(line); linesEl.appendChild(dot);
    return { it, el, line, dot, obj: anchors[it.id], w: 0, h: 0 };
  });

  /* ---------- Layout / camera ---------- */
  let mini = false, Wpx = 1, Hpx = 1, progress = 0, dirty = true, visible = true, bounds = { minX: 8, maxX: 100 };
  function resize() {
    Wpx = host.clientWidth; Hpx = host.clientHeight;
    renderer.setSize(Wpx, Hpx, false);
    camera.aspect = Wpx / Hpx; camera.updateProjectionMatrix();
    const wide = Wpx > 900;
    bounds = wide ? { minX: 24, maxX: Wpx - 24, top: 170, bottom: Hpx - 120 } : { minX: 8, maxX: Wpx - 8, top: 150, bottom: Hpx - 90 };
    mini = !wide;
    labels.forEach((l) => { l.el.classList.toggle('mini', mini); l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
    if (mini) camera.setViewOffset(Wpx, Hpx, 0, Hpx * 0.06, Wpx, Hpx); else camera.clearViewOffset();
    dirty = true; schedule();
  }
  const v = new THREE.Vector3();
  const box = new THREE.Box3();

  function update(p) {
    const e = ss(0.22, 0.66, p);
    // explode
    lid.position.y = lidBase + 1.55 * e;
    batt.position.y = batt.userData.base.y + 0.22 * e;
    board.position.y = board.userData.base.y + 0.55 * e;
    esc.position.y = esc.userData.base.y + 0.55 * e;
    fc.position.y = fc.userData.base.y + 0.92 * e;
    rxA.position.set(rxA.userData.base.x - 0.18 * e, rxA.userData.base.y + 0.75 * e, rxA.userData.base.z);
    rxB.position.set(rxB.userData.base.x + 0.18 * e, rxB.userData.base.y + 0.75 * e, rxB.userData.base.z);
    arms.forEach((a) => {
      a.g.position.copy(a.corner).addScaledVector(a.dir, 0.6 * e);
      a.pod.position.y = a.podBase - 0.42 * e;
      a.motor.position.y = a.motorBase + 0.22 * e;
      a.prop.position.y = a.propBase + 0.85 * e;
      a.spinner.rotation.y = p * Math.PI * 6 * a.dirSpin;
    });
    shadow.material.opacity = 1 - 0.45 * e;

    // camera orbit (tied to scroll)
    const az = -0.8 + p * 2.3;
    const el = 0.34 + 0.34 * ss(0.15, 0.7, p);
    const vf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = Wpx > 900 ? 4.2 : 4.5;
    const r = Math.max(halfW / (vf * camera.aspect * (Wpx > 900 ? 0.55 : 1)), 2.6 / vf) * (1 + 0.16 * e);
    const ty = 0.25 + 0.3 * e;
    camera.position.set(r * Math.sin(az) * Math.cos(el), ty + r * Math.sin(el), r * Math.cos(az) * Math.cos(el));
    camera.lookAt(0, ty, 0);
  }

  function layoutLabels(p) {
    const left = [], right = [];
    labels.forEach((l, i) => {
      const a = labelAlpha(p, i);
      l.alpha = a;
      if (a <= 0.001) { l.el.style.opacity = 0; l.line.style.opacity = 0; l.dot.style.opacity = 0; return; }
      l.obj.getWorldPosition(v); v.project(camera);
      l.x = (v.x + 1) / 2 * Wpx; l.y = (1 - v.y) / 2 * Hpx;
      l.by = l.y - l.h / 2;
      left.push(l);
    });
    // balance: split visible labels into two columns by screen x
    left.sort((a, b) => a.x - b.x);
    right.push(...left.splice(Math.ceil(left.length / 2)));
    left.forEach((l) => { l.side = -1; }); right.forEach((l) => { l.side = 1; });
    const gap = 6;
    const shown = left.concat(right);
    if (!shown.length) return;
    if (mini) {
      // phones: numbered tags pinned to the parts; names live in the parts index below
      shown.forEach((l) => {
        l.el.style.transform = `translate3d(${(l.x + 6).toFixed(1)}px, ${(l.y - l.h - 4).toFixed(1)}px, 0)`;
        l.el.style.opacity = l.alpha;
        l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        l.dot.style.opacity = l.alpha; l.line.style.opacity = 0;
      });
      return;
    }
    box.setFromObject(drone);
    let minAX = Infinity, maxAX = -Infinity;
    for (let k = 0; k < 8; k++) {
      v.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(camera);
      const sx = (v.x + 1) / 2 * Wpx; minAX = Math.min(minAX, sx); maxAX = Math.max(maxAX, sx);
    }
    // the bounding box is loose; pull the columns in a little
    const shrink = (maxAX - minAX) * 0.04; minAX += shrink; maxAX -= shrink;
    const off = Wpx > 900 ? 48 : 14;
    [left, right].forEach((col) => {
      col.sort((a, b) => a.by - b.by);
      const top = bounds.top, bottom = bounds.bottom;
      for (let k = 0; k < col.length; k++) {
        const prev = col[k - 1];
        col[k].by = Math.max(col[k].by, top, prev ? prev.by + prev.h + gap : top);
      }
      for (let k = col.length - 1; k >= 0; k--) {
        const next = col[k + 1];
        col[k].by = Math.min(col[k].by, (next ? next.by - gap : bottom) - col[k].h);
      }
      col.forEach((l) => {
        // technical-drawing layout: two label columns outside the airframe's projected extent
        let bx = l.side > 0 ? maxAX + off : minAX - off - l.w;
        bx = clamp(bx, bounds.minX, bounds.maxX - l.w);
        l.el.style.transform = `translate3d(${bx.toFixed(1)}px, ${l.by.toFixed(1)}px, 0)`;
        l.el.style.opacity = l.alpha;
        const lx = l.side > 0 ? bx : bx + l.w;
        const ly = l.by + Math.min(14, l.h / 2);
        l.line.setAttribute('x1', l.x.toFixed(1)); l.line.setAttribute('y1', l.y.toFixed(1));
        l.line.setAttribute('x2', lx.toFixed(1)); l.line.setAttribute('y2', ly.toFixed(1));
        l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        l.line.style.opacity = l.alpha * 0.85; l.dot.style.opacity = l.alpha;
      });
    });
  }

  let raf = 0;
  function schedule() { if (!raf) raf = requestAnimationFrame(draw); }
  function draw() {
    raf = 0;
    if (!visible || !dirty) return;
    dirty = false;
    update(progress);
    renderer.render(scene, camera);
    layoutLabels(progress);
    if (onFrame) onFrame(progress);
  }

  new ResizeObserver(resize).observe(host);
  resize();
  window.MC.visibilityGate(host, (vis) => { visible = vis; if (vis) { dirty = true; schedule(); } });
  window.addEventListener('mc:theme', () => { dirty = true; schedule(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => resize());

  return {
    setProgress(p) { progress = p; dirty = true; schedule(); },
    dispose() { renderer.dispose(); }
  };
}
