/* Static homepage helpers (no Fresha / Next.js code):
   country tabs in «التصفح حسب المدينة», carousel arrows, language dialog, app video. */
(function () {
  'use strict';
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---- country tabs ---- */
  var radios = qa('input[name="lm-relatedLandingPages"]');
  if (radios.length) {
    var lab = function (r) { return document.querySelector('label[for="' + r.id + '"]'); };
    var onCls = lab(radios[0]) ? lab(radios[0]).className : '';
    var offCls = radios[1] && lab(radios[1]) ? lab(radios[1]).className : '';
    var paint = function () {
      radios.forEach(function (r) {
        var p = document.getElementById('carousel-linking-module-' + r.value), l = lab(r);
        if (p) { p.classList.toggle('d_none', !r.checked); p.classList.toggle('d_flex', r.checked); }
        if (l && onCls && offCls) l.className = r.checked ? onCls : offCls;
      });
    };
    radios.forEach(function (r) { r.addEventListener('change', paint); });
    paint();
  }

  /* ---- carousel arrows (reviews, city lists) ---- */
  function scroller(btn) {
    var n = btn.parentElement;
    for (var i = 0; i < 6 && n; i++, n = n.parentElement) {
      var c = qa('*', n).filter(function (e) {
        var cs = getComputedStyle(e); return (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 4;
      });
      if (c.length) return c[0];
    }
    return null;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-qa$="-next"],button[data-qa$="-prev"]');
    if (!b) return;
    var sc = scroller(b); if (!sc) return;
    e.preventDefault();
    var next = /-next$/.test(b.getAttribute('data-qa'));
    var rtl = getComputedStyle(sc).direction === 'rtl';
    var d = sc.clientWidth * 0.85 * (next ? 1 : -1) * (rtl ? -1 : 1);
    sc.scrollBy({ left: d, behavior: 'smooth' });
  });

  /* ---- language dialog ---- */
  var LANGS = [['ar', 'العربية'], ['en', 'English'], ['tr', 'Türkçe'], ['fr', 'Français'], ['de', 'Deutsch'], ['ru', 'Русский'],
    ['uk', 'Українська'], ['es', 'Español'], ['it', 'Italiano'], ['id', 'Bahasa Indonesia'], ['th', 'ไทย'], ['zh-CN', '中文'],
    ['tl', 'Filipino'], ['hi', 'हिन्दी'], ['ur', 'اردو'], ['fa', 'فارسی']];
  var css = document.createElement('style');
  css.textContent = '#fpk-lg{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '#fpk-lg .b{background:#fff;border-radius:20px;max-width:640px;width:100%;max-height:86vh;overflow:auto;padding:22px 22px 26px;box-shadow:0 20px 60px rgba(0,0,0,.25)}' +
    '#fpk-lg .h{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}#fpk-lg .h b{font-size:20px}' +
    '#fpk-lg .x{border:0;background:#f2f2f2;width:36px;height:36px;border-radius:50%;font-size:20px;cursor:pointer}' +
    '#fpk-lg .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}' +
    '#fpk-lg .g button{border:1px solid #e3e3e3;background:#fff;border-radius:12px;padding:12px 14px;font:inherit;font-size:15px;cursor:pointer;text-align:start}' +
    '#fpk-lg .g button:hover{border-color:#141414}#fpk-lg .g button.on{border:2px solid #6950f3}' +
    '.fpk-lgb{display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 16px;border-radius:999px;border:1px solid #d9d9d9;background:#fff;color:#141414;font:inherit;font-size:15px;font-weight:600;cursor:pointer;white-space:nowrap;transition:border-color .2s,box-shadow .2s}' +
    '.fpk-lgb:hover{border-color:#141414;box-shadow:0 2px 8px rgba(0,0,0,.08)}.fpk-lgb svg{flex:0 0 auto}' +
    'nav .justify-self_flex-end{display:flex!important;align-items:center;gap:12px}' +
    '.hd-end{display:flex;align-items:center;gap:10px}' +
    '@media (max-width:600px){.fpk-lgb{height:36px;padding:0 12px;font-size:14px}}';
  document.head.appendChild(css);
  function cur() { try { return (window.FreshaLang && window.FreshaLang.current()) || 'ar'; } catch (e) { return 'ar'; } }
  (function label() {
    var c = cur(), n = 'العربية';
    LANGS.forEach(function (l) { if (l[0] === c) n = l[1]; });
    qa('.fpk-lgb span').forEach(function (s) { s.textContent = n; });
  })();
  function openLang() {
    if (document.getElementById('fpk-lg')) return;
    var c = cur();
    var o = document.createElement('div'); o.id = 'fpk-lg'; o.setAttribute('translate', 'no'); o.className = 'notranslate';
    o.innerHTML = '<div class="b" role="dialog" aria-modal="true"><div class="h"><b>اختر اللغة</b><button type="button" class="x" aria-label="إغلاق">×</button></div><div class="g">' +
      LANGS.map(function (l) { return '<button type="button" data-l="' + l[0] + '"' + (l[0] === c ? ' class="on"' : '') + '>' + l[1] + '</button>'; }).join('') + '</div></div>';
    o.addEventListener('click', function (e) {
      if (e.target === o || e.target.classList.contains('x')) { o.remove(); return; }
      var b = e.target.closest('button[data-l]'); if (!b) return;
      var code = b.getAttribute('data-l');
      if (window.FreshaLang) window.FreshaLang.set(code); else location.reload();
    });
    document.body.appendChild(o);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-qa="footer-language-selector"],[data-qa="language-selector"],[data-fpk-lang-btn]');
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); openLang();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var o = document.getElementById('fpk-lg'); if (o) o.remove(); } });

  /* ---- app video ---- */
  qa('video').forEach(function (v) { v.muted = true; var p = v.play && v.play(); if (p && p.catch) p.catch(function () {}); });

  /* ---- bookings counter: rises slowly to MAX, then falls back to MIN, and repeats ---- */
  (function () {
    var el = document.getElementById('fpk-count'); if (!el) return;
    var MIN = 54300, MAX = 57600, KEY = 'fpk_cnt';
    var st = null;
    try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    var v = st && st.v >= MIN && st.v <= MAX ? st.v : MIN, dir = st && st.d ? st.d : 1;
    function show() { el.textContent = v.toLocaleString('en-US'); }
    show();
    function step() {
      v += dir * (3 + Math.floor(Math.random() * 10));
      if (v >= MAX) { v = MAX; dir = -1; }
      if (v <= MIN) { v = MIN; dir = 1; }
      show();
      el.classList.add('tick'); setTimeout(function () { el.classList.remove('tick'); }, 260);
      try { localStorage.setItem(KEY, JSON.stringify({ v: v, d: dir })); } catch (e) {}
      setTimeout(step, 650 + Math.random() * 500);
    }
    setTimeout(step, 900);
  })();

  /* ---- app buttons -> our app page ---- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-qa="download-app-btn"],[data-qa="download-app-btn-footer"],[data-qa="get-app"]');
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); location.assign('/ar/download-app/');
  }, true);
})();
