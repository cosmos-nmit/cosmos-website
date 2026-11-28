/* COSMOS · Variant C · Gallery: orbital carousel, index grid, FLIP lightbox */
(function () {
  'use strict';
  var ORB = window.ORB, G = window.COSMOS_GALLERY, rm = ORB.rm, BASE = '../shared/assets/gallery/';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var TAU = Math.PI * 2, pad = function (n) { return String(n).padStart(2, '0'); };
  var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var all = G.items, byId = {}; all.forEach(function (it) { byId[it.id] = it; });
  var albumTitle = {}; G.albums.forEach(function (a) { albumTitle[a.slug] = a.title; });

  var stage = $('.stage'), ringEl = $('.oring'), ringView = $('[data-ringview]'), grid = $('[data-grid]');
  var capEl = $('[data-cap]'), ctrEl = $('[data-ctr]'), live = $('[data-live]');
  var view = rm ? 'grid' : 'ring', album = 'all';
  var list = all.slice();          // items in current album, in order
  var rotA = 0;                    // ring position in slot units; front = item whose slot == rotA (mod n)
  var vel = 0, dragging = false, moving = null;

  function imgHTML(it, cls) {
    return '<span class="lq ' + (cls || '') + '" style="position:absolute;inset:0;background-image:url(' + it.lqip + ')"></span>' +
      '<img src="' + BASE + it.src800 + '" alt="' + esc(it.caption) + '" loading="lazy" decoding="async" style="position:relative" onload="this.classList.add(\'ld\')">' +
      (it.type === 'video' ? '<span class="badge">Video</span>' : '');
  }

  /* ---------- Build chips, ring cards, grid tiles (once) ---------- */
  var chips = $('[data-chips]');
  chips.innerHTML = [{ slug: 'all', title: 'All' }].concat(G.albums).map(function (a) {
    var n = a.slug === 'all' ? all.length : all.filter(function (i) { return i.album === a.slug; }).length;
    return '<button type="button" class="chip" data-album="' + a.slug + '" aria-pressed="' + (a.slug === 'all') + '">' + esc(a.title) + ' <small>' + n + '</small></button>';
  }).join('');

  var cards = {};
  all.forEach(function (it) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'card'; b.tabIndex = -1; b.dataset.id = it.id;
    b.setAttribute('aria-label', it.caption + (it.type === 'video' ? ' (video)' : ''));
    b.innerHTML = imgHTML(it).replace(' src="', ' data-x="'); b.dataset.src = BASE + it.src800;
    ringEl.appendChild(b);
    cards[it.id] = { el: b, ang: 0, vis: 0, on: false };
  });
  grid.innerHTML = all.map(function (it, i) {
    return '<li data-id="' + it.id + '"><button type="button" class="tile" data-id="' + it.id + '"><span class="fr">' + imgHTML(it) + '</span>' +
      '<span class="meta"><b>' + esc(it.caption) + '</b><span>' + pad(i + 1) + '</span></span></button></li>';
  }).join('');

  /* ---------- Ring geometry: an ellipse seen in perspective; cards face the viewer ---------- */
  var geo = {};
  function measure() {
    var w = stage.clientWidth, h = stage.clientHeight;
    var narrow = w < 600; VIS = narrow ? 8 : 12;
    geo.cw = narrow ? w * 0.5 : Math.max(140, Math.min(320, w * 0.25)); geo.ch = geo.cw * 0.66;
    geo.rx = narrow ? w * 0.34 : Math.min(w * 0.44, 660); geo.rz = Math.min(340, w * 0.34); geo.ry = h * 0.12;
    stage.style.setProperty('--cw', geo.cw + 'px'); stage.style.setProperty('--ch', geo.ch + 'px');
  }
  // At most VIS slots share the ellipse; with more photos the extra ones wait 'behind' the ring and rotate in.
  var VIS = 12;
  var step = function () { return 1; };
  var slotAng = function () { return TAU / Math.max(2, Math.min(list.length, VIS)); };
  var wrapN = function (d, n) { return ((d % n) + n + n / 2) % n - n / 2; };
  function frontIndex() { var n = list.length; return ((Math.round(rotA) % n) + n) % n; }
  var lastFront = -1;
  function render() {
    var fi = frontIndex();
    all.forEach(function (it) {
      var c = cards[it.id]; if (!c.on && c.vis <= 0) { if (c.el.style.display !== 'none') c.el.style.display = 'none'; return; }
      var n = list.length, d = wrapN(c.ang - rotA, n), t = d * slotAng(), cs = Math.cos(t), sn = Math.sin(t), depth = (cs + 1) / 2;
      var win = n > VIS ? Math.max(0, Math.min(1, VIS / 2 - Math.abs(d))) : 1;
      if (win <= 0) { c.el.style.display = 'none'; return; }
      if (!c.src) { c.src = 1; $('img', c.el).src = c.el.dataset.src; } // lazy: load only frames that enter the ring
      c.el.style.display = '';
      c.el.style.transform = 'translate3d(' + (sn * geo.rx).toFixed(1) + 'px,' + (-(1 - cs) * geo.ry).toFixed(1) + 'px,' + ((cs - 1) * geo.rz).toFixed(1) + 'px)';
      c.el.style.opacity = (win * c.vis * (0.12 + 0.88 * Math.pow(depth, 3))).toFixed(3);
      c.el.style.zIndex = Math.round(depth * 100);
    });
    if (fi !== lastFront && list[fi]) {
      lastFront = fi;
      $$('.card.front', ringEl).forEach(function (e) { e.classList.remove('front'); });
      cards[list[fi].id].el.classList.add('front');
      var it = list[fi];
      ctrEl.textContent = pad(fi + 1) + ' / ' + pad(list.length);
      capEl.innerHTML = '<b>' + esc(it.caption) + '</b> <span>· ' + esc(albumTitle[it.album] || '') + '</span>';
    }
  }
  function announce() { var it = list[frontIndex()]; if (it) live.textContent = 'Photo ' + (frontIndex() + 1) + ' of ' + list.length + ': ' + it.caption; }

  /* ---------- Motion: snapping, inertia, wheel, keys ---------- */
  function snapTo(target, dur) {
    if (moving) moving.kill();
    var o = { a: rotA }; goal = target;
    moving = gsap.to(o, { a: target, duration: dur == null ? 0.6 : dur, ease: ORB.EASE.out, onUpdate: function () { rotA = o.a; render(); }, onComplete: announce });
  }
  function nearest(a) { var s = step(); return Math.round(a / s) * s; }
  var goal = 0; // pending snap target, so rapid key/button presses accumulate
  function go(d) { var busy = moving && moving.isActive(); snapTo((busy ? goal : nearest(rotA)) + d * step(), 0.55); }
  function goToIndex(i) { var s = step(), cur = nearest(rotA), ci = frontIndex(), n = list.length; var d = ((i - ci) % n + n) % n; if (d > n / 2) d -= n; snapTo(cur + d * s, 0.6); }

  var px0 = 0, t0 = 0, moved = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (view !== 'ring' || e.button > 0) return;
    dragging = true; moved = 0; px0 = e.clientX; t0 = performance.now(); vel = 0;
    if (moving) moving.kill();
    stage.setPointerCapture(e.pointerId); stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dx = e.clientX - px0, now = performance.now(), dt = Math.max(1, now - t0);
    moved += Math.abs(dx);
    var da = -dx / (geo.rx * Math.sin(slotAng()));
    rotA += da; vel = da / dt * 16; px0 = e.clientX; t0 = now; render();
  });
  function release(e) {
    if (!dragging) return;
    dragging = false; stage.classList.remove('dragging');
    // inertia: carry velocity, then settle on the nearest frame
    var target = nearest(rotA + vel * 14);
    snapTo(target, Math.min(1.2, 0.5 + Math.abs(vel) * 4));
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('click', function (e) {
    if (moved > 6) return;
    var c = e.target.closest('.card'); if (!c) return;
    var i = list.indexOf(byId[c.dataset.id]);
    if (i === frontIndex()) openLb(i, c); else { goToIndex(i); stage.focus({ preventScroll: true }); }
  });
  var wheelT;
  stage.addEventListener('wheel', function (e) {
    if (view !== 'ring') return;
    e.preventDefault();
    if (moving) moving.kill();
    rotA += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.008; render();
    clearTimeout(wheelT); wheelT = setTimeout(function () { snapTo(nearest(rotA), 0.45); }, 120);
  }, { passive: false });
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var i = frontIndex(); openLb(i, cards[list[i].id].el); }
  });
  $('[data-prev]').addEventListener('click', function () { go(-1); });
  $('[data-next]').addEventListener('click', function () { go(1); });

  /* ---------- Album chips: polar FLIP re-layout of the ring, 2D FLIP of the grid ---------- */
  function setAlbum(slug) {
    album = slug;
    $$('.chip', chips).forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.album === slug)); });
    var next = all.filter(function (i) { return slug === 'all' || i.album === slug; });
    // grid
    var gState = (!rm && view === 'grid' && window.Flip) ? Flip.getState($$('li', grid)) : null;
    $$('li', grid).forEach(function (li) { li.hidden = next.indexOf(byId[li.dataset.id]) < 0; });
    if (gState) Flip.from(gState, { duration: ORB.DUR.reveal * 0.8, ease: ORB.EASE.out, absolute: true, scale: true,
      onEnter: function (els) { return gsap.fromTo(els, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5 }); },
      onLeave: function (els) { return gsap.to(els, { opacity: 0, scale: 0.9, duration: 0.3 }); } });
    // ring: every surviving card tweens from its old angle to its new slot; others fade in/out
    // slots stay congruent to list index (mod n); the ring turns to the nearest slot of photo 01
    var n = next.length, oldN = list.length, r0 = nearest(rotA), base = r0 - (((r0 % n) + n) % n);
    if (r0 - base > n / 2) base += n;
    all.forEach(function (it) { var c = cards[it.id]; if (c.on) c.ang = rotA + wrapN(c.ang - rotA, oldN); });
    list = next; lastFront = -1;
    var anim = view === 'ring' && !rm;
    var o = { a: rotA }, tl = gsap.timeline({ onUpdate: render, onComplete: function () { render(); announce(); } });
    if (moving) moving.kill();
    all.forEach(function (it) {
      var c = cards[it.id], idx = next.indexOf(it);
      if (idx > -1) {
        var target = base + idx; if (idx > n / 2) target -= n;
        if (!c.on) { c.ang = target; c.on = true; tl.to(c, { vis: 1, duration: anim ? 0.6 : 0 }, anim ? 0.15 : 0); }
        else tl.to(c, { ang: target, vis: 1, duration: anim ? 0.8 : 0, ease: ORB.EASE.out }, 0);
      } else if (c.on) { c.on = false; tl.to(c, { vis: 0, duration: anim ? 0.35 : 0 }, 0); }
    });
    tl.to(o, { a: base, duration: anim ? 0.8 : 0, ease: ORB.EASE.out, onUpdate: function () { rotA = o.a; } }, 0);
  }
  chips.addEventListener('click', function (e) { var c = e.target.closest('.chip'); if (c && c.dataset.album !== album) setAlbum(c.dataset.album); });

  /* ---------- Orbit / Index toggle (FLIP from projected card boxes into the contact sheet) ---------- */
  var segBtns = $$('.seg button');
  if (rm) { var rb = segBtns[0]; rb.disabled = true; rb.textContent = 'Orbit (off: reduced motion)'; }
  function setView(v) {
    if (v === view && !(v === 'grid' && grid.hidden)) return;
    var from = {};
    if (v === 'grid' && !rm && !ringView.hidden) list.forEach(function (it) { var c = cards[it.id]; if (+c.el.style.opacity > 0.35) from[it.id] = c.el.getBoundingClientRect(); });
    view = v;
    segBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
    ringView.hidden = v !== 'ring'; grid.hidden = v !== 'grid';
    if (v === 'ring') { measure(); render(); if (!rm) gsap.fromTo(ringEl, { opacity: 0, rotationX: 8 }, { opacity: 1, rotationX: 0, duration: ORB.DUR.reveal, ease: ORB.EASE.out }); return; }
    if (rm) return;
    $$('li:not([hidden]) .fr', grid).forEach(function (fr, i) {
      var r0 = from[fr.parentNode.dataset.id], r1 = fr.getBoundingClientRect();
      if (!r0 || r1.top > innerHeight) { gsap.fromTo(fr.parentNode, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.25 + Math.min(i, 12) * 0.02, clearProps: 'all' }); return; }
      gsap.fromTo(fr, { x: r0.left - r1.left, y: r0.top - r1.top, scaleX: r0.width / r1.width, scaleY: r0.height / r1.height, transformOrigin: '0 0' },
        { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: ORB.DUR.reveal, ease: ORB.EASE.out, clearProps: 'transform' });
    });
  }
  segBtns.forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });
  grid.addEventListener('click', function (e) {
    var t = e.target.closest('.tile'); if (!t) return;
    openLb(list.indexOf(byId[t.dataset.id]), $('img', t));
  });

  /* ---------- Lightbox with shared-element FLIP ---------- */
  var lb = $('[data-lb]'), lbImg = $('[data-lb-img]'), lbView = $('[data-lb-view]');
  var lbIdx = 0, lastFocus = null, zoom = 1, panX = 0, panY = 0;
  function srcEl(i) {
    var it = list[i];
    if (view === 'ring') { var c = cards[it.id].el; return $('img', c); }
    return $('li[data-id="' + it.id + '"] img', grid);
  }
  function fillLb(i) {
    var it = list[i]; lbIdx = i;
    lbImg.src = BASE + it.src; lbImg.alt = it.caption; lbImg.width = it.w; lbImg.height = it.h;
    $('[data-lb-cap]').textContent = it.caption + (it.type === 'video' && !/video/i.test(it.caption) ? ' (video placeholder)' : '');
    $('[data-lb-cr]').textContent = it.credit + ' · ' + (albumTitle[it.album] || '');
    $('[data-lb-ctr]').textContent = pad(i + 1) + ' / ' + pad(list.length);
    $('[data-lb-vid]').hidden = it.type !== 'video';
    setZoom(1);
  }
  function fitRect(it) {
    var r = lbView.getBoundingClientRect(), pad = 16, s = Math.min((r.width - pad * 2) / it.w, (r.height - pad * 2) / it.h, 1.6);
    var w = it.w * s, h = it.h * s; return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
  }
  function ghost(from, to, src, done) {
    var g = document.createElement('img'); g.src = src; g.className = 'ghost'; g.alt = '';
    Object.assign(g.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
    document.body.appendChild(g);
    gsap.to(g, { left: to.left, top: to.top, width: to.width, height: to.height, duration: 0.55, ease: ORB.EASE.out, onComplete: function () { g.remove(); done(); } });
  }
  function openLb(i, from) {
    if (i < 0) return;
    if (from && from.tagName !== 'IMG') from = $('img', from) || from;
    lastFocus = document.activeElement;
    fillLb(i);
    lb.hidden = false; document.body.classList.add('lb-open');
    if (ORB.lenis) ORB.lenis.stop();
    var it = list[i], r0 = from && from.getBoundingClientRect();
    if (rm || !r0 || !r0.width) { gsap.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: 0.3 }); $('[data-lb-close]').focus(); return; }
    gsap.set(lbImg, { opacity: 0 });
    gsap.fromTo(lb, { backgroundColor: 'rgba(8,8,26,0)' }, { backgroundColor: 'rgba(8,8,26,.94)', duration: 0.45 });
    gsap.fromTo([$('.lb__top', lb), $('.lb__bot', lb)], { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.25 });
    ghost(r0, fitRect(it), from.currentSrc || from.src, function () { gsap.set(lbImg, { opacity: 1 }); });
    $('[data-lb-close]').focus();
  }
  function closeLb() {
    if (lb.hidden) return;
    var done = function () {
      lb.hidden = true; document.body.classList.remove('lb-open'); gsap.set([lb, lbImg], { clearProps: 'all' });
      if (ORB.lenis) ORB.lenis.start();
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    };
    if (view === 'ring' && !rm) { rotA = nearest(cards[list[lbIdx].id].ang); render(); lastFocus = stage; }
    var to = srcEl(lbIdx), r1 = to && to.getBoundingClientRect();
    if (view === 'grid') lastFocus = to.closest('.tile');
    if (rm || !r1 || r1.bottom < 0 || r1.top > innerHeight || zoom > 1) { gsap.to(lb, { opacity: 0, duration: 0.25, onComplete: done }); return; }
    var r0 = lbImg.getBoundingClientRect();
    gsap.set(lbImg, { opacity: 0 });
    gsap.to(lb, { backgroundColor: 'rgba(8,8,26,0)', duration: 0.45 });
    gsap.to([$('.lb__top', lb), $('.lb__bot', lb)], { opacity: 0, duration: 0.2 });
    ghost(r0, r1, lbImg.currentSrc || lbImg.src, done);
  }
  function step2(d) { var n = list.length; fillLb((lbIdx + d + n) % n); if (!rm) gsap.fromTo(lbImg, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: ORB.EASE.soft }); }
  function setZoom(z, ox, oy) {
    zoom = z; panX = 0; panY = 0;
    if (ox != null) lbImg.style.transformOrigin = ox + 'px ' + oy + 'px'; else lbImg.style.transformOrigin = '';
    lbImg.style.transform = z > 1 ? 'scale(' + z + ')' : '';
    lbImg.classList.toggle('zoomed', z > 1);
  }
  $('[data-lb-close]').addEventListener('click', closeLb);
  $('[data-lb-prev]').addEventListener('click', function () { step2(-1); });
  $('[data-lb-next]').addEventListener('click', function () { step2(1); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
    else if (e.key === 'ArrowRight') step2(1);
    else if (e.key === 'ArrowLeft') step2(-1);
    else if (e.key === 'Tab') { // focus trap
      var f = $$('button', lb).filter(function (b) { return b.offsetParent; }), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  // tap/click to zoom 2x at point, pinch to zoom, drag to pan when zoomed, swipe to change
  var ptrs = {}, pinch0 = 0, z0 = 1, sx = 0, sy = 0, swiped = false;
  lbView.addEventListener('pointerdown', function (e) {
    ptrs[e.pointerId] = e; lbView.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; swiped = false;
    var k = Object.keys(ptrs); if (k.length === 2) { var a = ptrs[k[0]], b = ptrs[k[1]]; pinch0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = zoom; }
  });
  lbView.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId]) return; var prev = ptrs[e.pointerId]; ptrs[e.pointerId] = e;
    var k = Object.keys(ptrs);
    if (k.length === 2 && pinch0) { var a = ptrs[k[0]], b = ptrs[k[1]]; zoom = Math.max(1, Math.min(3, z0 * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch0)); lbImg.style.transform = 'scale(' + zoom + ')'; lbImg.classList.toggle('zoomed', zoom > 1); swiped = true; }
    else if (zoom > 1) { panX += e.clientX - prev.clientX; panY += e.clientY - prev.clientY; lbImg.style.transform = 'translate(' + panX + 'px,' + panY + 'px) scale(' + zoom + ')'; if (Math.abs(e.clientX - sx) > 6) swiped = true; }
  });
  lbView.addEventListener('pointerup', function (e) {
    delete ptrs[e.pointerId]; if (Object.keys(ptrs).length) return; pinch0 = 0;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (zoom === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { swiped = true; step2(dx < 0 ? 1 : -1); }
  });
  lbView.addEventListener('pointercancel', function (e) { delete ptrs[e.pointerId]; });
  lbImg.addEventListener('click', function (e) {
    if (swiped) return;
    if (zoom > 1) setZoom(1); else { var r = lbImg.getBoundingClientRect(); setZoom(2, e.clientX - r.left, e.clientY - r.top); }
  });

  /* ---------- Init ---------- */
  measure();
  all.forEach(function (it, i) { var c = cards[it.id]; c.on = true; c.vis = 1; c.ang = i; });
  if (view === 'grid') setView('grid'); else render();
  announce();
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { measure(); render(); }, 100); });
  // intro: the ring spins up into place once (explains that it rotates)
  if (!rm) {
    var o = { a: -4 }; rotA = -4; render();
    gsap.fromTo(ringEl, { opacity: 0 }, { opacity: 1, duration: 0.6 });
    gsap.to(o, { a: 0, duration: 1.4, ease: ORB.EASE.out, delay: 0.2, onUpdate: function () { rotA = o.a; render(); } });
  }
})();
