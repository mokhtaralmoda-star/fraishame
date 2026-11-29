/* Phone field with country dial-code picker (all countries, flags, search).
   Default country = visitor country (IP country from FpkGeo, then time zone / booking country).
   The real input[name=phone] becomes hidden and always holds the full number "+<dial> <national>". */
(function () {
  'use strict';
  var DATA = window.FpkPhoneData || [];
  if (!DATA.length) return;
  var BY = {}; DATA.forEach(function (d) { BY[d[0]] = d; });
  var TOP = ['AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'JO', 'LB', 'TR'];
  var KEEP0 = { IT: 1, SM: 1, VA: 1, CI: 1, CG: 1, GA: 1, TG: 1 };
  var css = document.createElement('style');
  css.textContent =
    '.fph{position:relative;display:flex;direction:ltr;border:1px solid var(--line,#e8e2d9);border-radius:10px;background:#fff;transition:border-color .15s}' +
    '.fph:focus-within{border-color:var(--gold,#a7865a)}.fph.bad{border-color:#d4483b}' +
    '.fph-cc{display:flex;align-items:center;gap:7px;flex:0 0 auto;border:0;border-inline-end:1px solid var(--line,#e8e2d9);background:#faf8f5;border-radius:10px 0 0 10px;padding:0 10px 0 12px;font:inherit;font-size:15px;font-weight:600;color:#141414;cursor:pointer;min-height:46px}' +
    '.fph-cc img,.fph-it img{width:24px;height:18px;border-radius:3px;object-fit:cover;box-shadow:0 0 0 1px rgba(0,0,0,.08);flex:0 0 auto}' +
    '.fph-cc svg{width:12px;height:12px;opacity:.6}' +
    '.fph input.fph-n{flex:1;min-width:0;border:0!important;border-radius:0 10px 10px 0;padding:12px 14px;font-size:15px;outline:none;background:transparent;direction:ltr;text-align:left;letter-spacing:.3px}' +
    '.fph-dd{position:absolute;z-index:50;top:calc(100% + 6px);left:0;right:0;background:#fff;border:1px solid var(--line,#e8e2d9);border-radius:14px;box-shadow:0 14px 40px rgba(20,20,20,.16);direction:rtl;overflow:hidden}' +
    '.fph-dd[hidden]{display:none}' +
    '.fph-s{padding:10px;border-bottom:1px solid var(--line,#e8e2d9)}.fph-s input{width:100%;box-sizing:border-box;border:1px solid var(--line,#e8e2d9);border-radius:10px;padding:10px 12px;font:inherit;font-size:15px;outline:none}' +
    '.fph-s input:focus{border-color:var(--gold,#a7865a)}' +
    '.fph-l{max-height:260px;overflow-y:auto;overscroll-behavior:contain;padding:6px 0}' +
    '.fph-it{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;padding:9px 14px;font:inherit;font-size:15px;color:#141414;cursor:pointer;text-align:start}' +
    '.fph-it:hover,.fph-it.on{background:#f3ece2}.fph-it span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.fph-it b{font-weight:600;direction:ltr;color:#716b63;font-size:14px}' +
    '.fph-sep{height:1px;background:var(--line,#e8e2d9);margin:6px 14px}.fph-none{padding:14px;color:#716b63;font-size:14px;text-align:center}' +
    '.fph-hint{display:block;font-size:12.5px;color:#d4483b;margin-top:5px}.fph-hint[hidden]{display:none}';
  document.head.appendChild(css);

  function flag(iso) { return '/packages/img/flags/' + iso.toLowerCase() + '.svg'; }
  function norm(t) { return (t || '').toLowerCase().replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(); }
  function defaultIso(fallback) {
    var g = window.FpkGeo, ip = g && g.ip ? g.ip() : '';
    if (ip && BY[ip]) return ip;
    var c = g && g.code ? g.code() : '';
    if (c && BY[c]) return c;
    return BY[fallback] ? fallback : 'AE';
  }

  function mount(input) {
    if (!input || input.dataset.fph) return;
    input.dataset.fph = '1';
    var form = input.form;
    var wrap = document.createElement('div'); wrap.className = 'fph';
    wrap.innerHTML = '<button type="button" class="fph-cc" aria-haspopup="listbox" aria-label="رمز الدولة"><img alt=""><bdi></bdi><svg viewBox="0 0 12 12"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>' +
      '<input class="fph-n" type="tel" inputmode="tel" autocomplete="tel-national" aria-label="رقم الهاتف">' +
      '<div class="fph-dd" hidden><div class="fph-s"><input type="search" placeholder="ابحث باسم الدولة أو الرمز" aria-label="بحث عن دولة"></div><div class="fph-l" role="listbox"></div></div>';
    var hint = document.createElement('small'); hint.className = 'fph-hint'; hint.hidden = true;
    input.type = 'hidden'; input.removeAttribute('required');
    input.parentNode.insertBefore(wrap, input.nextSibling);
    wrap.parentNode.insertBefore(hint, wrap.nextSibling);
    var btn = wrap.querySelector('.fph-cc'), img = btn.querySelector('img'), code = btn.querySelector('bdi');
    var num = wrap.querySelector('.fph-n'), dd = wrap.querySelector('.fph-dd'), q = dd.querySelector('input'), list = dd.querySelector('.fph-l');
    var iso = '', touched = false;

    function nat() {
      var d = num.value.replace(/\D/g, '');
      if (!KEEP0[iso]) d = d.replace(/^0+/, '');
      return d;
    }
    function sync() {
      var c = BY[iso], d = nat();
      input.value = d ? '+' + c[3] + ' ' + d : '';
    }
    function set(i, keepTouched) {
      if (!BY[i]) return;
      iso = i; var c = BY[i];
      img.src = flag(i); img.alt = c[1]; code.textContent = '+' + c[3];
      num.placeholder = c[4] || '';
      btn.title = c[1];
      if (!keepTouched) touched = true;
      sync();
    }
    function row(c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'fph-it' + (c[0] === iso ? ' on' : ''); b.setAttribute('role', 'option'); b.dataset.iso = c[0];
      b.innerHTML = '<img loading="lazy" alt=""><span></span><b></b>';
      b.querySelector('img').src = flag(c[0]); b.querySelector('span').textContent = c[1]; b.querySelector('b').textContent = '+' + c[3];
      return b;
    }
    var SORTED = DATA.slice().sort(function (a, b) { return a[1].localeCompare(b[1], 'ar'); });
    function paint() {
      var t = norm(q.value), dig = q.value.replace(/\D/g, ''), frag = document.createDocumentFragment(), n = 0;
      function ok(c) { return !t || norm(c[1]).indexOf(t) !== -1 || c[2].toLowerCase().indexOf(t) !== -1 || (dig && String(c[3]).indexOf(dig) === 0) || c[0].toLowerCase() === t; }
      if (!t) {
        TOP.forEach(function (i) { if (BY[i]) { frag.appendChild(row(BY[i])); n++; } });
        var s = document.createElement('div'); s.className = 'fph-sep'; frag.appendChild(s);
      }
      SORTED.forEach(function (c) { if ((t || TOP.indexOf(c[0]) === -1) && ok(c)) { frag.appendChild(row(c)); n++; } });
      list.innerHTML = '';
      if (!n) { var e = document.createElement('div'); e.className = 'fph-none'; e.textContent = 'لا توجد نتائج'; list.appendChild(e); }
      list.appendChild(frag);
    }
    function open() { dd.hidden = false; q.value = ''; paint(); var on = list.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' }); setTimeout(function () { q.focus(); }, 30); }
    function close() { dd.hidden = true; }
    btn.addEventListener('click', function (e) { e.preventDefault(); dd.hidden ? open() : close(); });
    q.addEventListener('input', paint);
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var f = list.querySelector('.fph-it'); if (f) f.click(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); btn.focus(); }
    });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('.fph-it'); if (!b) return;
      set(b.dataset.iso); close(); num.focus();
    });
    document.addEventListener('mousedown', function (e) { if (!dd.hidden && !wrap.contains(e.target)) close(); });
    // typing / pasting an international number switches the country automatically
    num.addEventListener('input', function () {
      var v = num.value.trim();
      if (/^(\+|00)/.test(v)) {
        var d = v.replace(/^00/, '').replace(/\D/g, ''), best = null;
        for (var L = 4; L >= 1 && !best; L--) {
          var p = d.slice(0, L);
          var cands = DATA.filter(function (c) { return String(c[3]) === p; });
          if (cands.length) best = cands.filter(function (c) { return c[0] === iso; })[0] || cands.filter(function (c) { return TOP.indexOf(c[0]) !== -1; })[0] ||
            cands.filter(function (c) { return ({ 1: 'US', 7: 'RU', 44: 'GB', 47: 'NO', 61: 'AU', 262: 'RE', 590: 'GP', 599: 'CW' })[p] === c[0]; })[0] || cands[0];
        }
        if (best) { set(best[0]); num.value = d.slice(String(best[3]).length).replace(/^\s+/, ""); }
      }
      var lead = /^\s*\+/.test(num.value) ? '+' : '';
      num.value = lead + num.value.replace(/[^\d\s()-]/g, '').replace(/^\s+/, '');
      wrap.classList.remove('bad'); hint.hidden = true;
      sync();
    });
    num.addEventListener('blur', function () { if (num.value && !valid()) show(); });
    function valid() { var c = BY[iso], n = nat().length; return n >= Math.max(5, c[5]) && n <= Math.max(c[6], c[5]); }
    function show() {
      var c = BY[iso];
      wrap.classList.add('bad');
      hint.textContent = 'رقم غير صحيح لدولة ' + c[1] + ' (مثال: +' + c[3] + ' ' + (c[4] || '') + ')';
      hint.hidden = false;
    }
    if (form) form.addEventListener('reset', function () { setTimeout(function () { num.value = ''; input.value = ''; wrap.classList.remove('bad'); hint.hidden = true; }, 0); });
    set(defaultIso(input.dataset.country || 'AE'), true); touched = false;
    if (window.FpkGeo && window.FpkGeo.onUpdate) window.FpkGeo.onUpdate(function () { if (!touched && !num.value) set(defaultIso(iso), true); });
    input.fph = { valid: valid, show: show, iso: function () { return iso; }, set: function (i) { if (!touched && !num.value) set(i, true); }, focus: function () { num.focus(); } };
  }
  window.FpkPhone = { mount: mount };
  function auto() { document.querySelectorAll('input[name="phone"][data-fph-auto]').forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
