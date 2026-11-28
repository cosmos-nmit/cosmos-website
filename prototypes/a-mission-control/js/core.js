/* COSMOS / Mission Control : shared shell (classic script, runs after vendor GSAP/Lenis) */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  /* ---------- Motion tokens (mirror of CSS vars) ---------- */
  var MOTION = {
    dur: { micro: 0.18, short: 0.24, med: 0.45, reveal: 0.8, scene: 1 },
    ease: { out: 'expo.out', inOut: 'power3.inOut', snap: 'back.out(1.6)', linear: 'none' },
    css: { out: 'cubic-bezier(.22,1,.36,1)', inOut: 'cubic-bezier(.65,0,.35,1)' }
  };

  var params = new URLSearchParams(location.search);
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = mqReduce.matches || params.get('motion') === 'reduce';
  if (reduced) root.classList.add('rm');

  var conn = navigator.connection || {};
  var lowPower = params.get('power') === 'low' || !!conn.saveData ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (lowPower) root.classList.add('lowpower');

  var _gl = null;
  function webglOK() {
    if (_gl !== null) return _gl;
    if (params.get('webgl') === 'off') return (_gl = false);
    try {
      var c = document.createElement('canvas');
      _gl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { _gl = false; }
    return _gl;
  }

  var MC = window.MC = {
    MOTION: MOTION,
    reduced: reduced,
    lowPower: lowPower,
    webglOK: webglOK,
    canRich: function () { return !reduced && !lowPower && webglOK(); },
    dprCap: function () { return Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.75); },
    lenis: null,
    store: {
      get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
      set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
    }
  };

  /* ---------- Theme ---------- */
  var themeBtn = document.querySelector('.theme-toggle');
  function syncThemeBtn() {
    if (!themeBtn) return;
    var light = root.dataset.theme === 'light';
    themeBtn.setAttribute('aria-pressed', String(light));
    themeBtn.setAttribute('aria-label', light ? 'Switch to dark flight deck theme' : 'Switch to daylight console theme');
  }
  if (themeBtn) {
    syncThemeBtn();
    themeBtn.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      MC.store.set('mc-theme', root.dataset.theme);
      syncThemeBtn();
      window.dispatchEvent(new CustomEvent('mc:theme', { detail: root.dataset.theme }));
    });
  }

  /* ---------- Disabled (Phase 3) links ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[aria-disabled="true"]');
    if (a) e.preventDefault();
  });

  /* ---------- Header + mobile menu ---------- */
  var header = document.querySelector('.site-header');
  function onScrollHeader() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('mobile-menu');
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (MC.lenis) open ? MC.lenis.stop() : MC.lenis.start();
    if (open) { var f = menu.querySelector('a:not([aria-disabled="true"])'); if (f) f.focus(); }
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
    window.matchMedia('(min-width: 1241px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---------- Lenis + ScrollTrigger ---------- */
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (!reduced && window.Lenis && window.gsap && window.ScrollTrigger) {
    var lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    MC.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    // in-page anchors go through Lenis so the offset is consistent
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('aria-disabled') === 'true' || a.classList.contains('skip-link')) return;
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -72 }); }
    });
  }

  /* ---------- Reveal on view ---------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Count-up readouts ---------- */
  MC.countUp = function (el) {
    var to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || '0', 10);
    var suffix = el.dataset.suffix || '';
    var fmt = function (v) { return v.toFixed(dec) + suffix; };
    if (reduced || !window.gsap) { el.textContent = fmt(to); return; }
    var o = { v: 0 };
    gsap.to(o, { v: to, duration: 1.4, ease: 'power2.out', onUpdate: function () { el.textContent = fmt(o.v); } });
  };
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { MC.countUp(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Off-screen / hidden helper for render loops ---------- */
  MC.visibilityGate = function (el, cb) {
    var onScreen = true, tabVisible = !document.hidden;
    var fire = function () { cb(onScreen && tabVisible); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; fire(); }, { rootMargin: '100px' }).observe(el);
    }
    document.addEventListener('visibilitychange', function () { tabVisible = !document.hidden; fire(); });
  };

  /* Escape for content strings */
  MC.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
})();
