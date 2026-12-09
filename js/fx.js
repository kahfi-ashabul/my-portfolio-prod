/* ==========================================================================
   fx.js  -  cursor bintang, jejak rasi bintang, titik scroll
   Kamu TIDAK perlu mengedit file ini. Semua efek mati otomatis di HP/tablet
   dan saat pengunjung mengaktifkan "kurangi gerakan" di perangkatnya.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  /* ---------------------------------------------------------- titik scroll */
  var dots = null, dotsKey = '', dotLinks = [];
  function buildDots() {
    var secs = Array.prototype.slice.call(document.querySelectorAll('main > section.sec')).filter(function (s) {
      return s.offsetParent !== null && s.offsetHeight > 0;
    });
    var key = secs.map(function (s) { return s.id; }).join('|');
    if (key === dotsKey) { return secs; }
    dotsKey = key;
    if (!dots) {
      dots = document.createElement('nav');
      dots.className = 'sdots';
      dots.setAttribute('aria-label', 'Navigasi bagian');
      document.body.appendChild(dots);
      dots.addEventListener('click', function (e) {
        var a = e.target.closest('a');
        if (!a) { return; }
        e.preventDefault();
        var id = a.getAttribute('href');
        var link = document.querySelector('header a[data-nav][href="' + id + '"]');
        if (link) { link.click(); }
        else { var t = document.querySelector(id); if (t) { window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset, behavior: reduce ? 'auto' : 'smooth' }); } }
      });
    }
    dots.innerHTML = secs.map(function (s) {
      var n = s.getAttribute('data-name') || s.id;
      return '<a href="#' + s.id + '" aria-label="' + n + '"><i></i><span>' + n + '</span></a>';
    }).join('');
    dotLinks = Array.prototype.slice.call(dots.children);
    return secs;
  }
  function updateDots() {
    var secs = buildDots(), y = window.innerHeight * 0.4, idx = 0;
    secs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= y) { idx = i; } });
    dotLinks.forEach(function (a, i) {
      a.classList.toggle('on', i === idx);
      if (i === idx) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
    });
  }
  var tick = false;
  function onScroll() { if (tick) { return; } tick = true; requestAnimationFrame(function () { tick = false; updateDots(); }); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', function () { setTimeout(updateDots, 300); });
  setTimeout(updateDots, 600);

  /* ------------------------------------------- cursor bintang + rasi bintang */
  if (reduce || !fine) { return; }
  doc.classList.add('has-fx');

  var cv = document.createElement('canvas');
  cv.className = 'fx-cv';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  var W = 0, H = 0;
  function size() {
    var d = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  size();
  window.addEventListener('resize', size);

  var mx = -99, my = -99, rx = -99, ry = -99;
  var inside = false, down = false, hov = 0, hovT = 0, ang = 0, dark = true;
  var stars = [], dust = [], last = null, running = false;
  var HOVER = 'a,button,.btn,[data-nav],.sdots,.cp,.gal figure,.burger,.lb';
  var DARK = '.hero,.dark,.dark2,.nav,.lb,.sdots,.shutter,.intro';
  var L = 2000;

  function probe(x, y) {
    var el = document.elementFromPoint(x, y);
    if (!el) { return; }
    hovT = el.closest(HOVER) ? 1 : 0;
    dark = !!el.closest(DARK);
  }

  document.addEventListener('mousemove', function (e) {
    mx = e.clientX; my = e.clientY;
    if (!inside) { inside = true; rx = mx; ry = my; }
    probe(mx, my);
    var n = performance.now();
    if (!last || Math.hypot(mx - last.x, my - last.y) > 34) {
      var s = { x: mx, y: my, t: n, p: Math.random() * 6.283, d: dark };
      stars.push(s); last = s;
      if (stars.length > 90) { stars.shift(); }
    }
    if (Math.random() < 0.55) {
      dust.push({ x: mx, y: my, vx: (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.5) * 0.7, l: 1, d: dark });
      if (dust.length > 120) { dust.shift(); }
    }
    start();
  }, { passive: true });
  document.addEventListener('mouseleave', function () { inside = false; last = null; });
  document.addEventListener('mousedown', function () { down = true; });
  document.addEventListener('mouseup', function () { down = false; });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { running = false; } else { start(); } });

  function rgba(d, a, light) {
    return d ? 'rgba(' + (light ? '150,195,235' : '255,255,255') + ',' + a + ')'
             : 'rgba(' + (light ? '44,97,136' : '15,44,76') + ',' + a + ')';
  }
  function circ(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); if (fill) { ctx.fill(); } else { ctx.stroke(); } }
  function star4(x, y, R, rot) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = rot + i * Math.PI / 4, r = i % 2 === 0 ? R : R * 0.28;
      var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) { ctx.moveTo(px, py); } else { ctx.lineTo(px, py); }
    }
    ctx.closePath(); ctx.fill();
  }

  function frame() {
    if (!running) { return; }
    var n = performance.now();
    ctx.clearRect(0, 0, W, H);
    ang += 0.02;
    while (stars.length && n - stars[0].t > L) { stars.shift(); }

    ctx.lineWidth = 0.8;
    for (var a = 0; a < stars.length; a++) {
      var s1 = stars[a], l1 = 1 - (n - s1.t) / L;
      for (var b = a + 1; b < stars.length; b++) {
        var s2 = stars[b], dx = s1.x - s2.x, dy = s1.y - s2.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 95 || b === a + 1) {
          var l2 = 1 - (n - s2.t) / L, al = Math.min(l1, l2) * (b === a + 1 ? 0.5 : 0.3 * (1 - d / 95));
          if (al > 0) {
            ctx.strokeStyle = rgba(s2.d, al, true);
            ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
          }
        }
      }
    }
    for (var c = 0; c < stars.length; c++) {
      var s = stars[c], l = 1 - (n - s.t) / L, tw = 0.65 + 0.35 * Math.sin(n / 260 + s.p);
      ctx.fillStyle = rgba(s.d, l * tw, false);
      circ(s.x, s.y, 1.7 * (0.6 + l * 0.6), true);
      if (c % 3 === 0) {
        ctx.strokeStyle = rgba(s.d, l * tw * 0.7, true);
        var k = 5 * tw;
        ctx.beginPath(); ctx.moveTo(s.x - k, s.y); ctx.lineTo(s.x + k, s.y); ctx.moveTo(s.x, s.y - k); ctx.lineTo(s.x, s.y + k); ctx.stroke();
      }
    }
    for (var j = dust.length - 1; j >= 0; j--) {
      var p = dust[j];
      p.x += p.vx; p.y += p.vy; p.l -= 0.022;
      if (p.l <= 0) { dust.splice(j, 1); continue; }
      ctx.fillStyle = rgba(p.d, p.l * 0.8, true);
      circ(p.x, p.y, 2.2 * p.l, true);
    }

    if (inside) {
      hov += (hovT - hov) * 0.18;
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ctx.fillStyle = rgba(dark, 1, false);
      star4(mx, my, (down ? 7 : 9) + hov * 8, ang * (1 + hov * 3));
      ctx.strokeStyle = rgba(dark, 0.35 + hov * 0.4, true);
      ctx.lineWidth = 1;
      circ(rx, ry, 14 + hov * 8, false);
    }

    var idle = !inside && !stars.length && !dust.length;
    if (idle) { running = false; ctx.clearRect(0, 0, W, H); return; }
    requestAnimationFrame(frame);
  }
  function start() { if (!running && !document.hidden) { running = true; requestAnimationFrame(frame); } }
})();
