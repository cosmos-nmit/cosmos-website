/* COSMOS · Variant C · shared runtime: tokens, theme, nav, Lenis, reveals */
(function () {
  'use strict';
  var root = document.documentElement;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var q = location.search;
  var rm = mq.matches || /[?&](rm=1|motion=reduce)/.test(q); // test switches: ?motion=reduce (or ?rm=1)
  root.classList.add('js');
  if (rm) root.classList.add('rm');

  /* Motion tokens (mirror the CSS custom properties) */
  var DUR = { micro: 0.18, ui: 0.24, reveal: 0.8, draw: 1.4 };
  var EASE = { out: 'expo.out', soft: 'power3.out', inout: 'power2.inOut', none: 'none' };

  /* Capability detection: ?power=low and ?webgl=off force the static fallbacks */
  var conn = navigator.connection || {};
  var lowPower = /[?&]power=low/.test(q) || !!conn.saveData ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  var gl = null;
  function webglOK() {
    if (gl !== null) return gl;
    if (/[?&]webgl=off/.test(q)) return (gl = false);
    try { var c = document.createElement('canvas'); gl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { gl = false; }
    return gl;
  }
  var ORB = window.ORB = {
    rm: rm, lowPower: lowPower, webglOK: webglOK, DUR: DUR, EASE: EASE, lenis: null, C: window.COSMOS,
    canRich: function () { return !rm && !lowPower && webglOK(); },
    dprCap: function () { return Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.75); },
    esc: function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    /* calls cb(true/false) as the element enters/leaves the viewport or the tab is hidden */
    visibilityGate: function (el, cb) {
      var on = true, tab = !document.hidden, fire = function () { cb(on && tab); };
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { on = en[0].isIntersecting; fire(); }, { rootMargin: '100px' }).observe(el);
      document.addEventListener('visibilitychange', function () { tab = !document.hidden; fire(); });
    }
  };

  /* Theme: light by default for this variant. Set before paint in <head>; this wires the toggle. */
  var KEY = 'cosmos-c-theme';
  function setTheme(t, save) {
    root.setAttribute('data-theme', t);
    if (save) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
    });
  }
  setTheme(root.getAttribute('data-theme') || 'light', false);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-theme-toggle]');
    if (b) { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true); window.dispatchEvent(new CustomEvent('orb:theme')); }
    var d = e.target.closest('a[aria-disabled="true"]');
    if (d) e.preventDefault();
  });

  /* Mobile menu */
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    var close = function () { nav.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); };
    menuBtn.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) { var f = nav.querySelector('a:not([aria-disabled])'); if (f) f.focus(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { close(); menuBtn.focus(); } });
    nav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && !a.hasAttribute('aria-disabled')) close(); });
  }

  var yr = document.querySelector('[data-year]');
  if (yr) yr.textContent = new Date().getFullYear();

  if (!window.gsap) { root.classList.remove('js'); return; }
  var plugins = [window.ScrollTrigger, window.Flip, window.MotionPathPlugin].filter(Boolean);
  gsap.registerPlugin.apply(gsap, plugins);
  gsap.defaults({ ease: EASE.soft, duration: DUR.reveal });

  /* Lenis smooth scroll (not under reduced motion). Native keys still scroll. */
  if (!rm && window.Lenis && window.ScrollTrigger) {
    var lenis = ORB.lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      var el = document.querySelector(a.getAttribute('href'));
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -72 }); if (a.classList.contains('skip')) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }
    });
  }

  /* Section reveals: 800 ms rise + fade; fade-only under reduced motion */
  ORB.reveal = function (scope) {
    var els = (scope || document).querySelectorAll('[data-reveal]');
    if (!window.ScrollTrigger) { gsap.set(els, { opacity: 1, y: 0 }); return; }
    ScrollTrigger.batch(els, {
      start: 'top 88%', once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: rm ? 0.5 : DUR.reveal, ease: EASE.soft, stagger: 0.08, overwrite: true }); }
    });
  };

  /* Count-up readouts for [data-count] */
  ORB.count = function (el) {
    var to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suf || '';
    var fmt = function (v) { return v.toFixed(dec) + suf; };
    if (rm) { el.textContent = fmt(to); return; }
    var o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () {
      gsap.to(o, { v: to, duration: 1.2, ease: 'power2.out', onUpdate: function () { el.textContent = fmt(o.v); } });
    } });
  };

  window.addEventListener('DOMContentLoaded', function () { ORB.reveal(); });
  window.addEventListener('load', function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); });
})();
