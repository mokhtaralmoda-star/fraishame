/* Language switcher: the site is authored in Arabic. When the visitor picks another
   language from the Fresha language dialog, the page is translated automatically
   (Google Website Translator) and switched to left-to-right. Arabic restores the original. */
(function () {
  'use strict';
  var MAP = {
    'العربية': 'ar', 'English': 'en', 'Bahasa Indonesia': 'id', 'Bahasa Melayu': 'ms', 'Deutsch': 'de',
    'Nederlands': 'nl', 'Português|Brasil': 'pt', 'português|Portugal': 'pt', 'Português': 'pt', 'português': 'pt',
    'Tiếng Việt': 'vi', 'Türkçe': 'tr', 'dansk': 'da', 'español': 'es', 'français': 'fr', 'hrvatski': 'hr',
    'italiano': 'it', 'lietuvių': 'lt', 'magyar': 'hu', 'norsk bokmål': 'no', 'polski': 'pl', 'română': 'ro',
    'shqip': 'sq', 'slovenščina': 'sl', 'srpski': 'sr', 'suomi': 'fi', 'svenska': 'sv', 'čeština': 'cs',
    'Ελληνικά': 'el', 'български': 'bg', 'русский': 'ru', 'українська': 'uk', 'ไทย': 'th',
    '中文|中国': 'zh-CN', '中文|香港': 'zh-TW', '中文': 'zh-CN', '日本語': 'ja', '한국어': 'ko'
  };
  var RTL = { ar: 1, he: 1, iw: 1, fa: 1, ur: 1 };
  var LS = 'fpk_lang';

  function current() {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^\/;]*\/([^;]+)/);
    var v = m ? decodeURIComponent(m[1]) : '';
    if (!v) { try { v = localStorage.getItem(LS) || ''; } catch (e) {} }
    return v || 'ar';
  }
  function clearCookie() {
    var host = location.hostname, parts = host.split('.');
    var doms = ['', host, '.' + host];
    if (parts.length > 2) doms.push('.' + parts.slice(-2).join('.'));
    doms.forEach(function (d) {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
    });
  }
  function setLang(code) {
    clearCookie();
    try { localStorage.setItem(LS, code); } catch (e) {}
    if (code !== 'ar') {
      document.cookie = 'googtrans=/ar/' + code + '; path=/; max-age=31536000';
      document.cookie = 'googtrans=/ar/' + code + '; path=/; max-age=31536000; domain=' + location.hostname;
    }
  }
  function codeFromCard(card) {
    var ps = card.querySelectorAll('p'), a = [], i;
    for (i = 0; i < ps.length; i++) a.push((ps[i].getAttribute('data-orig') || ps[i].textContent || '').trim());
    var key2 = a.slice(0, 2).join('|');
    return MAP[key2] || MAP[a[0]] || null;
  }

  var lang = current();
  // keep cookie and storage in sync (e.g. cookie removed but storage kept)
  if (lang !== 'ar' && !/googtrans=/.test(document.cookie)) setLang(lang);

  if (lang !== 'ar') {
    // Translated page: left-to-right layout and Google translator.
    document.documentElement.setAttribute('dir', RTL[lang] ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('data-fpk-lang', lang);
    var css = document.createElement('style');
    css.textContent = 'body{top:0!important;position:static!important}' +
      '.goog-te-banner-frame,iframe.skiptranslate,body>.skiptranslate,#goog-gt-tt,.goog-te-balloon-frame,.goog-tooltip,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf{display:none!important}' +
      '.goog-text-highlight{background:none!important;box-shadow:none!important}' +
      ':root{--fpk-dir:' + (RTL[lang] ? 'rtl' : 'ltr') + '}' +
      '#fpk-gt{position:absolute!important;left:-9999px!important;top:-9999px!important;height:0;overflow:hidden}';
    (document.head || document.documentElement).appendChild(css);

    // Short loading veil until the translation is applied (max 4 s), so the visitor sees the change.
    document.documentElement.classList.add('fpk-tr-wait');
    var vcss = document.createElement('style');
    vcss.textContent = 'html.fpk-tr-wait body>*{visibility:hidden!important}' +
      'html.fpk-tr-wait body:after{content:"\\2026";visibility:visible;position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:600 28px/1 system-ui,sans-serif;color:#111;background:#fff;z-index:2147483647}';
    (document.head || document.documentElement).appendChild(vcss);
    var unveil = function () { document.documentElement.classList.remove('fpk-tr-wait'); };
    setTimeout(unveil, 4000);
    new MutationObserver(function () {
      if (/translated-(ltr|rtl)/.test(document.documentElement.className)) setTimeout(unveil, 250);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    // React-safe DOM patch: translation wraps text nodes, avoid crashes on re-render.
    if (typeof Node === 'function' && Node.prototype && !Node.prototype.__fpkPatched) {
      Node.prototype.__fpkPatched = true;
      var rc = Node.prototype.removeChild, ib = Node.prototype.insertBefore;
      Node.prototype.removeChild = function (child) {
        if (child && child.parentNode !== this) { if (child.parentNode) return rc.call(child.parentNode, child); return child; }
        return rc.apply(this, arguments);
      };
      Node.prototype.insertBefore = function (n, ref) {
        if (ref && ref.parentNode !== this) return ib.call(this, n, null);
        return ib.apply(this, arguments);
      };
    }

    window.fpkGtInit = function () {
      try {
        new window.google.translate.TranslateElement({ pageLanguage: 'ar', autoDisplay: false }, 'fpk-gt');
      } catch (e) {}
    };
    var boot = function () {
      if (!document.getElementById('fpk-gt')) {
        var d = document.createElement('div'); d.id = 'fpk-gt'; document.body.appendChild(d);
      }
      var s = document.createElement('script');
      s.src = 'https://translate.google.com/translate_a/element.js?cb=fpkGtInit';
      s.async = true; document.body.appendChild(s);
    };
    if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
  }


  // Small fixes for common machine-translation slips (English).
  if (lang === 'en') {
    var FIX = [[/\bbouquets\b/g, 'packages'], [/\bBouquets\b/g, 'Packages'], [/\bbouquet\b/g, 'package'], [/\bBouquet\b/g, 'Package'],
      [/^the hair$/, 'Hair'], [/^women$/, 'Women'], [/^men$/, 'Men'], [/^Classification$/, 'Category'], [/^State$/, 'Country'],
      [/^the hour$/, 'Time'], [/^today$/, 'Day'], [/^Package offers$/, 'Show packages'], [/^research$/, 'Search'], [/^anytime$/, 'Any time']];
    var fixing = false;
    var fixNode = function (n) {
      var v = n.nodeValue, t = v.trim(); if (!t) return;
      var o = v;
      for (var i = 0; i < FIX.length; i++) {
        if (FIX[i][0].source.charAt(0) === '^') { if (FIX[i][0].test(t)) v = v.replace(t, FIX[i][1]); }
        else v = v.replace(FIX[i][0], FIX[i][1]);
      }
      if (v !== o) n.nodeValue = v;
    };
    var fixAll = function () {
      if (fixing) return; fixing = true;
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) fixNode(n);
      fixing = false;
    };
    var tmr = 0;
    var startFix = function () {
      new MutationObserver(function () { clearTimeout(tmr); tmr = setTimeout(fixAll, 120); })
        .observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) startFix(); else document.addEventListener('DOMContentLoaded', startFix);
  }

  // On our own pages (no Fresha menu) show a small button to return to Arabic.
  if (lang !== 'ar' && /^\/ar\/packages/.test(location.pathname)) {
    var addBtn = function () {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'notranslate'; b.setAttribute('translate', 'no');
      b.textContent = 'العربية';
      b.style.cssText = 'position:fixed;bottom:18px;left:18px;z-index:9999;background:#111;color:#fff;border:0;border-radius:999px;padding:10px 18px;font:600 14px/1 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.18);cursor:pointer';
      b.onclick = function () { setLang('ar'); location.reload(); };
      document.body.appendChild(b);
    };
    if (document.body) addBtn(); else document.addEventListener('DOMContentLoaded', addBtn);
  }

  // Intercept the Fresha language dialog so it switches language inside our site.
  function card(e) { var t = e.target; return t && t.closest ? t.closest('[data-qa="supported-locale"],[data-qa="suggested-locale"],[data-qa$="-locale"]') : null; }
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function (type) {
    window.addEventListener(type, function (e) { if (card(e)) e.stopImmediatePropagation(); }, true);
  });
  function choose(e) {
    var c = card(e); if (!c) return;
    var code = codeFromCard(c); if (!code) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (code === current()) { location.reload(); return; }
    setLang(code);
    var path = location.pathname;
    if (!/^\/ar(\/|$)/.test(path)) path = '/ar/';
    location.replace(path + location.search + location.hash);
  }
  window.addEventListener('click', choose, true);
  window.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && card(e)) choose(e); }, true);

  // Remember original language labels before translation changes them.
  function tagCards() {
    var ps = document.querySelectorAll('[data-qa$="-locale"] p:not([data-orig])');
    for (var i = 0; i < ps.length; i++) { ps[i].setAttribute('data-orig', ps[i].textContent.trim()); ps[i].classList.add('notranslate'); ps[i].setAttribute('translate', 'no'); }
  }
  function watch() {
    tagCards();
    new MutationObserver(tagCards).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
  window.FreshaLang = { current: current, set: function (c) { setLang(c); location.reload(); } };
})();
