/* COSMOS · Variant C · Home: orbit hero, countdown, highlights */
(function () {
  'use strict';
  var ORB = window.ORB, C = window.COSMOS, rm = ORB.rm, NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* --- Copy from shared content --- */
  var m = C.nextMission;
  $('[data-c="status"]').textContent = m.status;
  $('[data-c="finalsLabel"]').textContent = m.finalsLabel;
  $('[data-c="venue"]').textContent = m.venue;

  /* --- Tick ring (72 ticks, majors every 30°) --- */
  var tg = $('.orbits .ticks');
  for (var i = 0; i < 72; i++) {
    var a = i * 5 * Math.PI / 180, major = i % 6 === 0, r1 = 285, r2 = major ? 274 : 280;
    var l = document.createElementNS(NS, 'line');
    l.setAttribute('class', 'o-tick');
    l.setAttribute('x1', (Math.sin(a) * r1).toFixed(1)); l.setAttribute('y1', (-Math.cos(a) * r1).toFixed(1));
    l.setAttribute('x2', (Math.sin(a) * r2).toFixed(1)); l.setAttribute('y2', (-Math.cos(a) * r2).toFixed(1));
    tg.appendChild(l);
  }

  /* --- Countdown: visual per second, screen readers get a static date (no live region) --- */
  var end = new Date(m.finals).getTime();
  var cd = { d: $('[data-cd="d"]'), h: $('[data-cd="h"]'), m: $('[data-cd="m"]'), s: $('[data-cd="s"]') };
  var pad = function (n, w) { n = String(Math.max(0, n)); while (n.length < (w || 2)) n = '0' + n; return n; };
  function tick() {
    var t = Math.max(0, end - Date.now()) / 1000;
    cd.d.textContent = pad(Math.floor(t / 86400), 3);
    cd.h.textContent = pad(Math.floor(t % 86400 / 3600));
    cd.m.textContent = pad(Math.floor(t % 3600 / 60));
    cd.s.textContent = pad(Math.floor(t % 60));
  }
  tick(); setInterval(tick, 1000);
  var sr = $('[data-cd-sr]');
  sr.textContent = Math.ceil((end - Date.now()) / 86400000) + ' days to go. Finals begin ' + m.finalsLabel + ' at ' + m.venue + '.';

  /* --- Highlights: stats, events --- */
  var st = $('[data-stats]');
  st.innerHTML = C.stats.map(function (s) {
    var v = s.value.toFixed(s.decimals || 0) + (s.suffix || '');
    return '<div class="stat" data-reveal><b data-count="' + s.value + '" data-dec="' + (s.decimals || 0) + '" data-suf="' + (s.suffix || '') + '">' + v + '</b><span>' + s.label + '</span></div>';
  }).join('');
  $('[data-events]').innerHTML = C.events.map(function (e) {
    return '<li><time>' + e.date + '</time><strong>' + e.name + '</strong><span class="m"><b>' + e.metric + '</b>' + e.metricLabel + '</span></li>';
  }).join('');
  $('[data-upcoming]').innerHTML = C.upcoming.map(function (e) {
    return '<li><time>' + e.date + '</time><strong>' + e.name + '</strong><span class="m">Planned</span></li>';
  }).join('');

  if (!window.gsap) return;
  st.querySelectorAll('[data-count]').forEach(ORB.count);

  /* --- Orbit hero --- */
  var marker = $('#marker'), path = $('#orbit-path');
  var orbitTw = gsap.to(marker, {
    duration: 28, ease: 'none', repeat: -1, paused: true,
    motionPath: { path: path, start: 0.62, end: 1.62 } // marker's dot sits at its local 0,0, same space as the path
  });

  if (rm) {
    orbitTw.progress(0.08); // static frame: marker parked on its orbit
    return;
  }

  var draw = document.querySelectorAll('.orbits .o-draw');
  var intro = gsap.timeline({ defaults: { ease: ORB.EASE.out } });
  intro.to(draw, { strokeDashoffset: 0, duration: ORB.DUR.draw, stagger: 0.1 })
       .to('.orbits .o-fade', { opacity: 1, duration: ORB.DUR.reveal, stagger: 0.12 }, 0.6)
       .add(function () { orbitTw.play(); }, 0.9);

  /* restrained parallax: rings drift a few degrees as the hero scrolls away */
  var hero = $('.hero');
  var sc = { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 };
  gsap.to('.orbits .p1', { rotation: 6, svgOrigin: '0 0', scrollTrigger: sc });
  gsap.to('.orbits .p2', { rotation: -10, svgOrigin: '0 0', scrollTrigger: sc });
  gsap.to('.orbits .p3', { rotation: 14, svgOrigin: '0 0', scrollTrigger: sc });
  gsap.to('.hero__fig', { yPercent: 8, ease: 'none', scrollTrigger: sc });

  /* pause the satellite when the hero is off-screen (rAF already pauses on hidden tabs) */
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top',
    onToggle: function (s) { if (intro.progress() === 1 || intro.time() > 0.9) s.isActive ? orbitTw.play() : orbitTw.pause(); } });
})();
