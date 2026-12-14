// Planory-Website: Bewegung & Feinschliff (Startseite im App-Overlay und alle Unterseiten).
// Reine Verschönerung: Ohne dieses Skript (oder bei „weniger Bewegung“ / Suchmaschinen) ist alles sofort sichtbar.
(function () {
  'use strict';
  if (window.__plBewegung) return;
  var BOT = /bot|crawler|spider|Google-InspectionTool|Lighthouse/i.test(navigator.userAgent || '');
  var RUHIG = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FEIN = window.matchMedia && matchMedia('(pointer: fine)').matches;

  function start(wurzel) {
    if (!wurzel || wurzel.__plBewegt) return;
    wurzel.__plBewegt = true;
    window.__plBewegung = true;
    if (BOT || RUHIG || !('IntersectionObserver' in window)) return;
    wurzel.classList.add('s-bewegt');
    var scroller = wurzel.id === 'landing-overlay' ? wurzel : window;
    var scrollY = function () { return scroller === window ? window.scrollY : scroller.scrollTop; };

    // 1) Erscheinen beim Scrollen – Elemente einer Gruppe nacheinander
    var ziele = [
      ['.s-seitenkopf > *', 0], ['.s-kopfzeile > *', 1], ['.s-feat-text > *', 1], ['.s-band-in > div > *', 1],
      ['.s-toc li', 1], ['.s-punkte li', 1], ['.s-schritte li', 1], ['.s-pos', 1], ['.s-fragen details', 1],
      ['.s-zitat', 0], ['.s-schluss-in > *', 1], ['.s-fn-teil > *', 1], ['.s-artikel > *', 0], ['.s-recht > *', 0],
      ['.s-fuss-in > div', 1], ['.s-inkl li', 1], ['.s-steckbrief > div', 1]
    ];
    var alle = [];
    ziele.forEach(function (z) {
      wurzel.querySelectorAll(z[0]).forEach(function (el, i) {
        if (el.hasAttribute('data-rein') || el.closest('.s-hero')) return;
        el.setAttribute('data-rein', '');
        if (z[1]) el.style.setProperty('--rv', Math.min(i, 8) * 70 + 'ms');
        alle.push(el);
      });
    });
    wurzel.querySelectorAll('.s-bild, .s-schirm:not(.s-buehne .s-schirm)').forEach(function (el) {
      if (el.closest('.s-bild') && el.classList.contains('s-schirm')) return;
      el.setAttribute('data-rein', 'bild'); alle.push(el);
    });
    var io = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('ist-da');
        io.unobserve(e.target);
        if (e.target.querySelector && e.target.querySelector('[data-zaehl]')) e.target.querySelectorAll('[data-zaehl]').forEach(zaehlen);
      });
    }, { rootMargin: '0px 0px 6% 0px', threshold: 0.01 });
    alle.forEach(function (el) { io.observe(el); });
    // Sicherheitsnetz: nichts bleibt unsichtbar
    setTimeout(function () { alle.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('ist-da'); }); }, 1800);

    // 2) Zahlen zählen hoch (€ 580.000, 49 % …)
    wurzel.querySelectorAll('.s-zahlen b').forEach(function (b) { b.setAttribute('data-zaehl', ''); });
    function zaehlen(b) {
      if (b.__gezaehlt) return; b.__gezaehlt = true;
      var text = b.textContent, m = text.match(/[\d.,]*\d/);
      if (!m) return;
      var roh = m[0], tausender = /\.\d{3}/.test(roh) ? '.' : (/,\d{3}(?!\d)/.test(roh) && !/,\d{1,2}$/.test(roh) ? ',' : '');
      var ziel = parseFloat(roh.split(tausender || '\u0000').join('').replace(',', '.'));
      if (!isFinite(ziel) || ziel === 0) return;
      var t0 = null, dauer = 1400;
      function form(v) { var s = Math.round(v).toString(); return tausender ? s.replace(/\B(?=(\d{3})+(?!\d))/g, tausender) : s; }
      function schritt(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dauer), e = 1 - Math.pow(1 - p, 3);
        b.textContent = text.replace(roh, p < 1 ? form(ziel * e) : roh);
        if (p < 1) requestAnimationFrame(schritt);
      }
      requestAnimationFrame(schritt);
    }
    wurzel.querySelectorAll('.s-zahlen').forEach(function (z) {
      var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { z.querySelectorAll('[data-zaehl]').forEach(zaehlen); o.disconnect(); } }, { threshold: 0.4 });
      o.observe(z);
    });

    // 3) Kopfzeile: kompakter + Lesefortschritt beim Scrollen
    var kopf = wurzel.querySelector('.s-kopf');
    var balken = null;
    if (kopf) { balken = document.createElement('div'); balken.className = 's-fortschritt'; balken.setAttribute('aria-hidden', 'true'); kopf.appendChild(balken); }
    // 4) App-Bilder: sanfte Tiefe beim Scrollen
    var tiefen = [].slice.call(wurzel.querySelectorAll('.s-bild .s-schirm, .s-buehne .s-a, .s-buehne .s-b'));
    var laeuft = false;
    function beimScrollen() {
      if (laeuft) return; laeuft = true;
      requestAnimationFrame(function () {
        laeuft = false;
        var y = scrollY();
        if (kopf) kopf.classList.toggle('s-kompakt', y > 24);
        if (balken) {
          var h = scroller === window ? document.documentElement.scrollHeight - innerHeight : scroller.scrollHeight - scroller.clientHeight;
          balken.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
        }
        var vh = innerHeight;
        tiefen.forEach(function (el, i) {
          var r = el.getBoundingClientRect();
          if (r.bottom < -100 || r.top > vh + 100) return;
          var p = (r.top + r.height / 2 - vh / 2) / vh;   // -1 … 1
          var st = el.classList.contains('s-b') ? -38 : el.classList.contains('s-a') ? 18 : -22;
          el.style.setProperty('--py', (p * st).toFixed(1) + 'px');
        });
      });
    }
    scroller.addEventListener('scroll', beimScrollen, { passive: true });
    window.addEventListener('resize', beimScrollen, { passive: true });
    beimScrollen();

    // 5) Startbild: Karten folgen leicht der Maus (nur Computer)
    var buehne = wurzel.querySelector('.s-buehne');
    if (buehne && FEIN) {
      var hero = buehne.closest('.s-hero') || buehne;
      hero.addEventListener('pointermove', function (e) {
        var r = buehne.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height;
        buehne.style.setProperty('--mx', Math.max(-1, Math.min(1, x)).toFixed(3));
        buehne.style.setProperty('--my', Math.max(-1, Math.min(1, y)).toFixed(3));
      });
      hero.addEventListener('pointerleave', function () { buehne.style.setProperty('--mx', 0); buehne.style.setProperty('--my', 0); });
    }
    // 6) Knöpfe: Lichtpunkt folgt der Maus
    if (FEIN) wurzel.addEventListener('pointermove', function (e) {
      var b = e.target.closest && e.target.closest('.s-btn');
      if (!b) return;
      var r = b.getBoundingClientRect();
      b.style.setProperty('--lx', (e.clientX - r.left) + 'px');
      b.style.setProperty('--ly', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  window.plBewegung = start;
  function auto() { var w = document.body && document.body.classList.contains('pl-site') ? document.body : null; if (w) start(w); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
