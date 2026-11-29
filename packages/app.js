(function () {
  'use strict';
  var D = window.FreshaPackages;
  var CO = D.COUNTRIES, CATS = D.CATEGORIES;
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var TZ = { 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM', 'Asia/Amman': 'JO', 'Asia/Beirut': 'LB', 'Europe/Istanbul': 'TR', 'Asia/Istanbul': 'TR' };
  var ALL_HERO = { title: 'باقات العناية المنزلية', sub: 'مختصون معتمدون يصلون إلى عنوانك بكامل أدواتهم ومنتجاتهم المعقمة، في الموعد الذي تختاره.' };

  function $(s) { return document.querySelector(s); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function LANG() { try { return (window.FreshaLang && window.FreshaLang.current()) || 'ar'; } catch (e) { return 'ar'; } }
  function pn(x, first) { var n = LANG() !== 'ar' && x.name_en ? x.name_en : x.name; return first ? n.split(' ')[0] : n; }
  function nmSpan(x, first) { var s = el('span', 'notranslate', pn(x, first)); s.setAttribute('translate', 'no'); return s; }
  function ic(name) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + name); s.appendChild(u); return s; }
  function safeImg(im, fallback) {
    im.addEventListener('error', function () {
      if (fallback && im.dataset.fb !== '1') { im.dataset.fb = '1'; im.src = fallback; }
      else { im.style.visibility = 'hidden'; }
    });
    return im;
  }
  function withIc(tag, cls, icon, text) { var e = el(tag, cls); e.appendChild(ic(icon)); e.appendChild(document.createTextNode(text)); return e; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function norm(t) { return (t || '').replace(/\s+/g, ' ').trim(); }

  var qs = new URLSearchParams(location.search);
  var ss = {};
  try { ss = JSON.parse(sessionStorage.getItem('fpk_sel')) || {}; } catch (e) {}
  function g(k) { return qs.get(k) || ss[k] || ''; }

  function catById(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i]; return null; }
  function catFromAny(v) {
    v = norm(v);
    if (!v || v === 'all' || v.indexOf('جميع') === 0) return 'all';
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === v || CATS[i].name === v) return CATS[i].id;
    for (i = 0; i < CATS.length; i++) if (v.indexOf(CATS[i].name) !== -1 || CATS[i].name.indexOf(v) !== -1) return CATS[i].id;
    return 'all';
  }
  function countryBy(v) { v = norm(v); for (var i = 0; i < CO.length; i++) if (CO[i].code === v || CO[i].name === v) return CO[i]; return null; }
  function countryFromText(t) {
    t = norm(t); if (!t) return null;
    for (var i = 0; i < CO.length; i++) {
      if (t.indexOf(CO[i].name) !== -1) return CO[i];
      for (var j = 0; j < CO[i].cities.length; j++) if (t.indexOf(CO[i].cities[j][0]) !== -1) return CO[i];
    }
    return null;
  }
  function cityFromText(c, t) { t = norm(t); for (var j = 0; j < c.cities.length; j++) if (t.indexOf(c.cities[j][0]) !== -1) return c.cities[j][0]; return ''; }
  function nearest(lat, lng) {
    var best = null, bd = 1e9;
    CO.forEach(function (c) { c.cities.forEach(function (ci) { var d = Math.pow(ci[1] - lat, 2) + Math.pow(ci[2] - lng, 2); if (d < bd) { bd = d; best = [c, ci[0]]; } }); });
    return best;
  }

  /* ---------- state ---------- */
  var PROS = window.FreshaPros || [];
  var state = { cat: catFromAny(g('cat')), country: null, city: '', date: g('date'), time: g('time'), pkg: qs.get('pkg') || '', pro: qs.get('pro') || '', gender: qs.get('g') || 'all', nat: qs.get('n') || '' };
  state.country = countryBy(g('country')) || countryFromText(g('city') + ' ' + g('loc'));
  if (state.country) state.city = cityFromText(state.country, g('city') + ' ' + g('loc'));
  var gps = g('gps');
  if (!state.country && gps) { var p = gps.split(','); var n = nearest(+p[0], +p[1]); if (n) { state.country = n[0]; state.city = n[1]; } }
  var guessed = !state.country;
  if (!state.country && window.FpkGeo) state.country = countryBy(window.FpkGeo.code());
  if (!state.country) { var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {} state.country = countryBy(TZ[tz] || 'AE'); }
  if (!state.city) state.city = state.country.cities[0][0];

  /* ---------- formatting ---------- */
  function diffPrice(a, b, c) {
    var pa = Math.max(c.step, Math.round(a * c.rate / c.step) * c.step), pb = Math.max(c.step, Math.round(b * c.rate / c.step) * c.step), v = Math.round((pa - pb) * 100) / 100;
    return c.step < 1 ? (v % 1 ? v.toFixed(1) : String(v)) : Math.round(v).toLocaleString('en-US');
  }
  function price(base, c) {
    var v = Math.max(c.step, Math.round(base * c.rate / c.step) * c.step);
    return c.step < 1 ? (v % 1 ? v.toFixed(1) : String(v)) : Math.round(v).toLocaleString('en-US');
  }
  function minPrice(cat) { var m = Infinity; cat.packages.forEach(function (p) { if (p.sessions === 1 && p.base < m) m = p.base; }); return m === Infinity ? cat.packages[0].base : m; }
  function nPk(n) { return n > 10 ? n + ' باقة' : n + ' باقات'; }
  function dur(m) {
    if (m < 60) return m + ' دقيقة';
    var h = Math.floor(m / 60), r = m % 60;
    var hs = h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : h <= 10 ? h + ' ساعات' : h + ' ساعة';
    return r ? hs + ' و' + r + ' دقيقة' : hs;
  }
  function visits(n) { return n === 1 ? 'زيارة واحدة' : n === 2 ? 'زيارتان' : n <= 10 ? n + ' زيارات' : n + ' زيارة'; }
  function dayLabel(v) {
    if (!v) return 'أي يوم';
    var d = new Date(v + 'T00:00:00'), t = new Date(); t.setHours(0, 0, 0, 0);
    var diff = Math.round((d - t) / 864e5);
    var L = LANG();
    if (L !== 'ar') {
      try {
        var ds = d.toLocaleDateString(L, { weekday: 'long', day: 'numeric', month: 'long' });
        if (diff === 0 || diff === 1) { var rr = new Intl.RelativeTimeFormat(L, { numeric: 'auto' }).format(diff, 'day'); ds = rr.charAt(0).toUpperCase() + rr.slice(1) + ', ' + ds; }
        return ds;
      } catch (e) {}
    }
    return (diff === 0 ? 'اليوم، ' : diff === 1 ? 'غداً، ' : '') + DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  /* ---------- filter bar ---------- */
  var fCat = $('#f-cat'), fCo = $('#f-country'), fCity = $('#f-city'), fDate = $('#f-date'), fTime = $('#f-time');
  function opt(sel, v, t) { var o = el('option', null, t); o.value = v; sel.appendChild(o); }
  opt(fCat, 'all', 'جميع التصنيفات');
  CATS.forEach(function (c) { opt(fCat, c.id, c.name); });
  CO.forEach(function (c) { opt(fCo, c.code, c.name); });
  function fillCities() { fCity.innerHTML = ''; state.country.cities.forEach(function (ci) { opt(fCity, ci[0], ci[0]); }); fCity.value = state.city; }
  var today = new Date(); today.setHours(0, 0, 0, 0);
  opt(fDate, '', 'أي يوم');
  for (var i = 0; i < 21; i++) { var d = new Date(today); d.setDate(d.getDate() + i); opt(fDate, iso(d), dayLabel(iso(d))); if (LANG() !== 'ar') { fDate.lastChild.className = 'notranslate'; fDate.lastChild.setAttribute('translate', 'no'); } }
  if (state.date && !Array.prototype.some.call(fDate.options, function (o) { return o.value === state.date; })) state.date = '';
  opt(fTime, '', 'أي ساعة');
  for (var h = 9; h <= 22; h++) { opt(fTime, pad(h) + ':00', pad(h) + ':00'); if (h < 22) opt(fTime, pad(h) + ':30', pad(h) + ':30'); }
  function syncBar() { fCat.value = state.cat; fCo.value = state.country.code; fillCities(); fDate.value = state.date; fTime.value = state.time; }

  function setCat(id, scroll) { state.cat = id; fCat.value = id; render(); pushUrl(); if (scroll) window.scrollTo({ top: $('#hero').offsetTop, behavior: 'smooth' }); }
  fCo.addEventListener('change', function () { state.country = countryBy(fCo.value); state.city = state.country.cities[0][0]; fillCities(); render(); pushUrl(); });
  fCity.addEventListener('change', function () { state.city = fCity.value; render(); pushUrl(); });
  fCat.addEventListener('change', function () { setCat(fCat.value); });
  fDate.addEventListener('change', function () { state.date = fDate.value; render(); pushUrl(); });
  fTime.addEventListener('change', function () { state.time = fTime.value; if (state.time && !state.date) { state.date = iso(today); fDate.value = state.date; } render(); pushUrl(); });
  $('#bar').addEventListener('submit', function (e) { e.preventDefault(); render(); pushUrl(); window.scrollTo({ top: $('#list-wrap').offsetTop - 130, behavior: 'smooth' }); });
  document.querySelectorAll('[data-go="all"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); setCat('all', true); }); });

  function pushUrl() {
    var p = new URLSearchParams();
    p.set('cat', state.cat); p.set('country', state.country.code); p.set('city', state.city);
    if (state.date) p.set('date', state.date);
    if (state.time) p.set('time', state.time);
    if (state.pkg) p.set('pkg', state.pkg);
    if (state.pro) p.set('pro', state.pro);
    if (state.gender !== 'all' && state.pkg) p.set('g', state.gender);
    if (state.nat && state.pkg) p.set('n', state.nat);
    var u = '/ar/packages/?' + p.toString();
    if (pushUrl.push) { history.pushState(null, '', u); pushUrl.push = false; } else history.replaceState(null, '', u);
    try { var s = JSON.parse(sessionStorage.getItem('fpk_sel')) || {}; s.cat = state.cat === 'all' ? 'all' : catById(state.cat).name; s.city = state.city; s.country = state.country.name; s.date = state.date; s.time = state.time; s.loc = ''; s.gps = ''; sessionStorage.setItem('fpk_sel', JSON.stringify(s)); } catch (e) {}
  }

  /* ---------- render ---------- */
  function renderHero() {
    var c = state.cat === 'all' ? null : catById(state.cat);
    $('#hero-bg').style.backgroundImage = 'url("' + (c ? c.img : CATS[5].img) + '")';
    $('#hero-title').textContent = c ? c.title : ALL_HERO.title;
    $('#hero-sub').textContent = c ? c.sub : ALL_HERO.sub;
    var cr = $('#crumbs'); cr.innerHTML = '';
    var a = el('a', null, 'الرئيسية'); a.href = '/ar/'; cr.appendChild(a);
    cr.appendChild(el('span', null, '/'));
    var b = el('a', null, 'الباقات'); b.href = '#'; b.onclick = function (e) { e.preventDefault(); setCat('all'); }; cr.appendChild(b);
    if (c) { cr.appendChild(el('span', null, '/')); cr.appendChild(el('span', null, c.name)); }
  }
  function renderTabs() {
    var t = $('#tabs'); t.innerHTML = '';
    [{ id: 'all', name: 'جميع التصنيفات' }].concat(CATS).forEach(function (c) {
      var b = el('button', 'tab' + (state.cat === c.id ? ' on' : ''), c.name); b.type = 'button';
      b.onclick = function () { setCat(c.id); window.scrollTo({ top: $('#list-wrap').offsetTop - 140, behavior: 'smooth' }); };
      t.appendChild(b);
    });
    var on = t.querySelector('.on');
    if (on) { var x = on.offsetLeft - t.clientWidth / 2 + on.clientWidth / 2; t.scrollLeft = x; }
  }
  function when() { return state.date ? dayLabel(state.date) + (state.time ? '، ' + state.time : '') : 'أي وقت'; }
  function renderHead() {
    var h = $('#list-head'); h.innerHTML = '';
    var c = state.cat === 'all' ? null : catById(state.cat);
    var l = el('div');
    l.appendChild(el('h2', null, c ? 'باقات خدمات ' + (c.name === 'الحلاقون' ? 'الحلاقة' : c.name) : 'اختر التصنيف'));
    l.appendChild(el('p', null, c ? c.intro + ' (' + nPk(c.packages.length) + ')' : 'واحد وعشرون تصنيفاً، وفي كل تصنيف من 6 إلى 12 باقة، من الأساسية حتى برامج الزيارات المتعددة.'));
    h.appendChild(l);
    var m = el('div', 'meta-pills');
    m.appendChild(withIc('span', 'pill', 'pin', state.city + '، ' + state.country.name));
    m.appendChild(withIc('span', 'pill', 'cal', when()));
    h.appendChild(m);
  }
  function card(cat, p) {
    var c = el('article', 'card' + (p.badge === 'الأكثر طلباً' ? ' feat' : ''));
    var ph = el('div', 'ph');
    var im = el('img'); safeImg(im, cat.img); im.src = p.img; im.alt = p.name; im.loading = 'lazy'; im.decoding = 'async'; im.width = 900; im.height = 675;
    ph.appendChild(im);
    if (p.badge) ph.appendChild(el('span', 'badge', p.badge));
    if (p.off) ph.appendChild(el('span', 'off-tag', 'خصم \u2066' + p.off + '%\u2069'));
    ph.appendChild(el('span', 'tier', p.tier));
    c.appendChild(ph);
    var b = el('div', 'body');
    b.appendChild(el('h3', null, p.name));
    b.appendChild(el('div', 'tagline', p.tagline));
    b.appendChild(el('p', 'desc', p.desc));
    var f = el('div', 'facts');
    f.appendChild(withIc('span', null, 'clock', dur(p.minutes) + (p.sessions > 1 ? ' للزيارة' : '')));
    f.appendChild(withIc('span', null, 'cal', visits(p.sessions)));
    f.appendChild(withIc('span', null, 'home', 'في عنوانك'));
    b.appendChild(f);
    var ul = el('ul', 'inc');
    p.includes.forEach(function (x) { var li = el('li'); li.appendChild(ic('check')); li.appendChild(document.createTextNode(x)); ul.appendChild(li); });
    b.appendChild(ul);
    b.appendChild(withIc('p', 'ideal', 'user', 'مناسبة لـ: ' + p.ideal));
    c.appendChild(b);
    var ft = el('div', 'foot-c');
    var pr = el('div', 'price'); pr.appendChild(el('small', null, p.sessions > 1 ? 'سعر البرنامج كاملاً' : 'السعر شامل التنقل'));
    if (p.off) pr.appendChild(el('s', 'was', price(p.was, state.country) + ' ' + state.country.currency));
    pr.appendChild(el('b', p.off ? 'now' : null, price(p.base, state.country))); pr.appendChild(el('i', null, state.country.currency));
    ft.appendChild(pr);
    var bt = el('button', 'book', 'احجز الآن'); bt.type = 'button'; bt.onclick = function () { goView(p.id, ''); };
    ft.appendChild(bt);
    c.appendChild(ft);
    return c;
  }
  function catCard(c) {
    var b = el('button', 'cc'); b.type = 'button';
    var im = el('img'); safeImg(im, ''); im.src = c.img; im.alt = c.name; im.loading = 'lazy'; b.appendChild(im);
    var t = el('div', 'cc-t');
    t.appendChild(el('h3', null, c.name));
    t.appendChild(el('span', null, nPk(c.packages.length) + ' · تبدأ من ' + price(minPrice(c), state.country) + ' ' + state.country.currency));
    var em = el('em', null, 'عرض الباقات'); em.appendChild(ic('arrow')); t.appendChild(em);
    b.appendChild(t);
    b.onclick = function () { setCat(c.id, true); };
    return b;
  }
  function render() {
    var pk = state.pkg ? findPkg(state.pkg) : null;
    if (state.pkg && !pk) state.pkg = state.pro = '';
    var view = !state.pkg ? 'list' : (state.pro && state.pro !== 'any' && proById(state.pro)) ? 'pro' : 'pros';
    document.body.setAttribute('data-view', view);
    if (window.FpkAdmin) window.FpkAdmin.page(view === 'list' ? 'الباقات' : view === 'pros' ? 'المحترفون' : 'ملف المحترف');
    if (view !== 'list') { renderFlow(view, pk); return; }
    renderHero(); renderTabs(); renderHead();
    var l = $('#list'); l.innerHTML = '';
    if (state.cat === 'all') {
      var cg = el('div', 'cgrid'); CATS.forEach(function (c) { cg.appendChild(catCard(c)); }); l.appendChild(cg);
    } else {
      var c = catById(state.cat), gr = el('div', 'grid');
      c.packages.forEach(function (p) { gr.appendChild(card(c, p)); }); l.appendChild(gr);
    }
    document.title = (state.cat === 'all' ? 'باقات الخدمة المنزلية' : 'باقات ' + catById(state.cat).name + ' في ' + state.city) + ' | فريشا';
  }

  /* ---------- professionals ---------- */
  function findPkg(id) { for (var i = 0; i < CATS.length; i++) for (var j = 0; j < CATS[i].packages.length; j++) if (CATS[i].packages[j].id === id) return { cat: CATS[i], p: CATS[i].packages[j] }; return null; }
  function proById(id) { for (var i = 0; i < PROS.length; i++) if (PROS[i].id === id) return PROS[i]; return null; }
  function prosFor(catId) { return PROS.filter(function (x) { return x.cats.indexOf(catId) !== -1; }); }
  function goView(pkg, pro) { state.pkg = pkg; state.pro = pro; pushUrl.push = true; render(); pushUrl(); window.scrollTo(0, 0); }
  window.addEventListener('popstate', function () {
    var q = new URLSearchParams(location.search);
    state.pkg = q.get('pkg') || ''; state.pro = q.get('pro') || ''; state.gender = q.get('g') || 'all'; state.nat = q.get('n') || '';
    if (q.get('cat')) state.cat = catFromAny(q.get('cat'));
    if (!modal.hidden) closeBook();
    syncBar(); render();
  });
  function stars(r) { var w = el('span', 'stars'); w.appendChild(ic('star')); w.appendChild(el('b', null, r.toFixed(1))); return w; }
  function yrs(n) { return n <= 10 ? n + ' سنوات خبرة' : n + ' سنة خبرة'; }
  function stepper(active) {
    var st = el('ol', 'stepper');
    ['الباقة', 'المحترف', 'الموعد والتأكيد'].forEach(function (t, i) {
      var li = el('li', i < active ? 'done' : i === active ? 'on' : '');
      var n = el('i'); if (i < active) n.appendChild(ic('check')); else n.textContent = i + 1;
      li.appendChild(n); li.appendChild(el('span', null, t)); st.appendChild(li);
    });
    return st;
  }
  function pkgBar(pk) {
    var b = el('div', 'pkbar');
    var im = el('img'); safeImg(im, pk.cat.img); im.src = pk.p.img; im.alt = ''; b.appendChild(im);
    var t = el('div', 'pkbar-t'); t.appendChild(el('small', null, pk.cat.name + ' · ' + pk.p.tier)); t.appendChild(el('b', null, pk.p.name));
    t.appendChild(el('span', null, dur(pk.p.minutes) + ' · ' + visits(pk.p.sessions) + ' · ' + state.city));
    b.appendChild(t);
    var pr = el('div', 'pkbar-p');
    if (pk.p.off) { pr.appendChild(el('span', 'off-mini', '\u2066-' + pk.p.off + '%\u2069')); pr.appendChild(el('s', 'was', price(pk.p.was, state.country))); }
    pr.appendChild(el('b', pk.p.off ? 'now' : null, price(pk.p.base, state.country))); pr.appendChild(el('i', null, state.country.currency)); b.appendChild(pr);
    var ch = el('button', 'link', 'تغيير الباقة'); ch.type = 'button'; ch.onclick = function () { goView('', ''); }; b.appendChild(ch);
    return b;
  }
  function backLink(text, fn) { var a = el('button', 'backlink'); a.type = 'button'; a.appendChild(ic('arrow')); a.appendChild(document.createTextNode(text)); a.onclick = fn; return a; }
  function proCard(x, pk) {
    var c = el('article', 'pro');
    var ph = el('button', 'pro-ph'); ph.type = 'button';
    var im = el('img'); safeImg(im, ''); im.src = x.img; im.alt = x.name; im.loading = 'lazy'; ph.appendChild(im);
    ph.onclick = function () { goView(pk.p.id, x.id); };
    c.appendChild(ph);
    var b = el('div', 'pro-b');
    var h = el('div', 'pro-h'); var h3 = el('h3'); h3.appendChild(nmSpan(x)); h.appendChild(h3); h.appendChild(stars(x.rating)); b.appendChild(h);
    b.appendChild(el('div', 'pro-t', x.title));
    var m = el('div', 'pro-m');
    m.appendChild(withIc('span', null, 'spark', yrs(x.years)));
    m.appendChild(withIc('span', null, 'pin', x.nationality));
    m.appendChild(withIc('span', null, 'user', x.languages.join('، ')));
    b.appendChild(m);
    var a = el('div', 'pro-a');
    var v = el('button', 'ghost', 'عرض الملف'); v.type = 'button'; v.onclick = function () { goView(pk.p.id, x.id); };
    var s2 = el('button', 'book', 'اختيار'); s2.type = 'button'; s2.onclick = function () { openBook(pk.cat, pk.p, x); };
    a.appendChild(v); a.appendChild(s2); b.appendChild(a);
    c.appendChild(b);
    return c;
  }
  function renderFlow(view, pk) {
    var l = $('#list'), h = $('#list-head'); l.innerHTML = ''; h.innerHTML = '';
    var wrap = el('div', 'flow');
    if (view === 'pros') {
      wrap.appendChild(backLink('رجوع إلى الباقات', function () { history.length > 1 ? history.back() : goView('', ''); }));
      wrap.appendChild(stepper(1));
      wrap.appendChild(pkgBar(pk));
      var hd = el('div', 'flow-h');
      var tt = el('div'); tt.appendChild(el('h2', null, 'اختر المحترف')); tt.appendChild(el('p', null, 'جميع المحترفين موثّقون ومدرّبون، ويصلون إلى عنوانك بكامل أدواتهم.')); hd.appendChild(tt);
      var seg = el('div', 'seg');
      [['all', 'عرض الكل'], ['f', 'نساء'], ['m', 'رجال']].forEach(function (o) {
        var b = el('button', state.gender === o[0] ? 'on' : '', o[1]); b.type = 'button';
        b.onclick = function () { state.gender = o[0]; render(); pushUrl(); };
        seg.appendChild(b);
      });
      var all = prosFor(pk.cat.id);
      var fl = el('div', 'filters'); fl.appendChild(seg);
      var natSel = el('select', 'natsel'); natSel.setAttribute('aria-label', 'الجنسية');
      opt(natSel, '', 'كل الجنسيات');
      var nats = {}; all.forEach(function (x) { if (state.gender === 'all' || x.gender === state.gender) nats[x.country] = (nats[x.country] || 0) + 1; });
      Object.keys(nats).sort(function (a, b) { return nats[b] - nats[a]; }).forEach(function (n) { opt(natSel, n, n + ' (' + nats[n] + ')'); });
      if (state.nat && !nats[state.nat]) state.nat = '';
      natSel.value = state.nat;
      natSel.onchange = function () { state.nat = natSel.value; render(); pushUrl(); };
      fl.appendChild(natSel);
      hd.appendChild(fl); wrap.appendChild(hd);
      var list = all.filter(function (x) { return (state.gender === 'all' || x.gender === state.gender) && (!state.nat || x.country === state.nat); });
      list.sort(function (a, b) { return b.rating - a.rating || b.years - a.years; });
      var gr = el('div', 'pros');
      var any = el('article', 'pro any');
      var ai = el('div', 'any-i'); ai.appendChild(ic('user')); any.appendChild(ai);
      var ab = el('div', 'pro-b'); ab.appendChild(el('h3', null, 'أي محترف متاح'));
      ab.appendChild(el('div', 'pro-t', state.gender === 'f' ? 'نختار لك أفضل مختصة متاحة في موعدك' : state.gender === 'm' ? 'نختار لك أفضل مختص متاح في موعدك' : 'نختار لك أفضل محترف متاح في موعدك'));
      var aa = el('div', 'pro-a'); var asel = el('button', 'book', 'اختيار'); asel.type = 'button';
      asel.onclick = function () { openBook(pk.cat, pk.p, { id: 'any', name: 'أي محترف متاح' + (state.gender === 'f' ? ' (أنثى)' : state.gender === 'm' ? ' (ذكر)' : ''), img: '', title: '' }); };
      aa.appendChild(asel); ab.appendChild(aa); any.appendChild(ab); gr.appendChild(any);
      list.forEach(function (x) { gr.appendChild(proCard(x, pk)); });
      wrap.appendChild(gr);
      if (!list.length) wrap.appendChild(el('p', 'empty', state.gender === 'f' ? 'لا تتوفر مختصات في هذا التصنيف حالياً، يمكنك اختيار «الكل» أو «أي محترف متاح».' : 'لا يتوفر مختصون في هذا التصنيف حالياً، يمكنك اختيار «الكل» أو «أي محترف متاح».'));
      document.title = 'اختر المحترف – ' + pk.p.name + ' | فريشا';
    } else {
      var x = proById(state.pro);
      wrap.appendChild(backLink('رجوع إلى المحترفين', function () { history.length > 1 ? history.back() : goView(pk.p.id, ''); }));
      wrap.appendChild(stepper(1));
      var pf = el('section', 'prof');
      var side = el('div', 'prof-side');
      var im = el('img'); safeImg(im, ''); im.src = x.img; im.alt = x.name; side.appendChild(im);
      var stats = el('div', 'prof-stats');
      [[x.rating.toFixed(1), x.count + ' تقييم'], [String(x.years), 'سنوات الخبرة'], [x.visits.toLocaleString('en-US'), 'زيارة منزلية']].forEach(function (s3) {
        var d = el('div'); d.appendChild(el('b', null, s3[0])); d.appendChild(el('span', null, s3[1])); stats.appendChild(d);
      });
      side.appendChild(stats);
      pf.appendChild(side);
      var main = el('div', 'prof-main');
      main.appendChild(el('small', 'prof-k', x.gender === 'f' ? 'مختصة معتمدة' : 'مختص معتمد'));
      var h2n = el('h2'); h2n.appendChild(nmSpan(x)); main.appendChild(h2n);
      main.appendChild(el('div', 'pro-t', x.title));
      var tags = el('div', 'prof-tags');
      tags.appendChild(withIc('span', 'pill', 'user', x.nationality));
      tags.appendChild(withIc('span', 'pill', 'spark', x.languages.join('، ')));
      tags.appendChild(withIc('span', 'pill', 'shield', 'هوية موثّقة'));
      main.appendChild(tags);
      main.appendChild(el('p', 'prof-bio', x.bio));
      var two = el('div', 'prof-two');
      var c1 = el('div'); c1.appendChild(el('h4', null, 'نقاط القوة')); var u1 = el('ul', 'inc'); x.highlights.forEach(function (t) { var li = el('li'); li.appendChild(ic('check')); li.appendChild(document.createTextNode(t)); u1.appendChild(li); }); c1.appendChild(u1);
      var c2 = el('div'); c2.appendChild(el('h4', null, 'الشهادات')); var u2 = el('ul', 'inc'); x.certs.forEach(function (t) { var li = el('li'); li.appendChild(ic('shield')); li.appendChild(document.createTextNode(t)); u2.appendChild(li); }); c2.appendChild(u2);
      two.appendChild(c1); two.appendChild(c2); main.appendChild(two);
      main.appendChild(el('h4', null, 'التخصصات'));
      var sp = el('div', 'prof-tags'); x.cats.forEach(function (cid) { var cc = catById(cid); if (cc) sp.appendChild(el('span', 'pill', cc.name)); }); main.appendChild(sp);
      var h4n = el('h4', null, 'من أعمال '); h4n.appendChild(nmSpan(x, true)); main.appendChild(h4n);
      var gal = el('div', 'gal'), seen = 0;
      x.cats.forEach(function (cid) { var cc = catById(cid); if (!cc) return; cc.packages.slice(0, 4).forEach(function (pp) { if (seen >= 6) return; var gi = el('img'); safeImg(gi, ''); gi.src = pp.img; gi.alt = pp.name; gi.loading = 'lazy'; gal.appendChild(gi); seen++; }); });
      main.appendChild(gal);
      main.appendChild(el('h4', null, 'آراء العملاء'));
      var rv = el('div', 'revs'); x.reviews.forEach(function (r) { var d = el('div', 'rev'); var hh = el('div', 'rev-h'); hh.appendChild(el('b', null, r.name)); hh.appendChild(stars(5)); d.appendChild(hh); d.appendChild(el('p', null, r.text)); rv.appendChild(d); }); main.appendChild(rv);
      pf.appendChild(main);
      wrap.appendChild(pf);
      var sticky = el('div', 'choose');
      var info = el('div', 'choose-i'); info.appendChild(el('small', null, pk.p.name + ' · ' + dur(pk.p.minutes)));
      var pr2 = el('b', pk.p.off ? 'now' : null, price(pk.p.base, state.country) + ' ' + state.country.currency);
      var prow = el('div', 'choose-p'); prow.appendChild(pr2);
      if (pk.p.off) { prow.appendChild(el('s', 'was', price(pk.p.was, state.country) + ' ' + state.country.currency)); prow.appendChild(el('span', 'off-mini', 'خصم \u2066' + pk.p.off + '%\u2069')); }
      info.appendChild(prow);
      sticky.appendChild(info);
      var cb = el('button', 'book'); if (LANG() === 'ar') cb.textContent = 'اختيار ' + x.name.split(' ')[0] + ' والمتابعة'; else { cb.appendChild(document.createTextNode('المتابعة مع ')); cb.appendChild(nmSpan(x, true)); } cb.type = 'button'; cb.onclick = function () { openBook(pk.cat, pk.p, x); };
      sticky.appendChild(cb);
      wrap.appendChild(sticky);
      document.title = x.name + ' – ' + x.title + ' | فريشا';
    }
    l.appendChild(wrap);
  }

  /* ---------- booking (explicit submission of reservation details to the admin) ---------- */
  var modal = $('#modal'), cur = null;
  function row(k, v, cls) { var d = el('div', cls || null); d.appendChild(el('span', null, k)); d.appendChild(el('span', null, v)); return d; }
  function fillSum(box) {
    box.innerHTML = '';
    box.appendChild(row('الباقة', cur.p.name + ' – ' + cur.p.tier));
    if (cur.name) { box.appendChild(row('الاسم', cur.name)); var rph = row('الهاتف', cur.phone); rph.lastChild.setAttribute('dir', 'ltr'); box.appendChild(rph); }
    if (cur.pro) { var rp = row('المحترف', pn(cur.pro)); rp.lastChild.className = 'notranslate'; rp.lastChild.setAttribute('translate', 'no'); box.appendChild(rp); }
    box.appendChild(row('المدة', dur(cur.p.minutes) + ' · ' + visits(cur.p.sessions)));
    box.appendChild(row('مكان الخدمة', cur.addr || ('عنوانك في ' + state.city + '، ' + state.country.name)));
    var rw = row('الموعد', state.date && state.time ? dayLabel(state.date) + (LANG() === 'ar' ? '، ' : ', ') + state.time : 'يُحدَّد أعلاه'); if (LANG() !== 'ar' && state.date && state.time) { rw.lastChild.className = 'notranslate'; rw.lastChild.setAttribute('translate', 'no'); } box.appendChild(rw);
    if (cur.p.off) {
      box.appendChild(row('السعر قبل الخصم', price(cur.p.was, state.country) + ' ' + state.country.currency, 'was-r'));
      box.appendChild(row('الخصم (\u2066' + cur.p.off + '%\u2069)', '- ' + diffPrice(cur.p.was, cur.p.base, state.country) + ' ' + state.country.currency, 'off-r'));
    }
    if (cur.planObj) { box.appendChild(row('خيار الدفع', cur.planObj.t)); box.appendChild(row('المطلوب الآن', money(cur.planObj.now))); if (cur.planObj.rest) box.appendChild(row('المتبقي عند الزيارة', money(cur.planObj.rest))); }
    if (cur.payLabel) box.appendChild(row('طريقة الدفع', cur.payLabel));
    box.appendChild(row('الإجمالي', price(cur.p.base, state.country) + ' ' + state.country.currency, 'tot'));
  }
  function buildWhen() {
    var w = $('#m-when'); w.innerHTML = '';
    var a = el('label', 'in'); a.appendChild(el('span', null, 'اليوم')); var sd = fDate.cloneNode(true); a.appendChild(sd);
    var b = el('label', 'in'); b.appendChild(el('span', null, 'الساعة')); var st = fTime.cloneNode(true); b.appendChild(st);
    sd.querySelector('option[value=""]').remove(); st.querySelector('option[value=""]').remove();
    sd.value = state.date || sd.options[0].value; st.value = state.time || '18:00';
    function upd() { state.date = sd.value; state.time = st.value; fDate.value = state.date; fTime.value = state.time; renderHead(); pushUrl(); fillSum($('#m-sum')); }
    sd.onchange = st.onchange = upd;
    w.appendChild(a); w.appendChild(b);
    state.date = sd.value; state.time = st.value; fDate.value = state.date; fTime.value = state.time; renderHead(); pushUrl();
  }
  function openBook(cat, p, pro) {
    cur = { cat: cat, p: p, addr: '', pro: pro || null, sending: false };
    if (window.FpkAdmin) window.FpkAdmin.page('بيانات الحجز');
    modal.querySelector('.sheet').classList.remove('ck'); $('#m-step1').hidden = false; $('#m-pay').hidden = true; $('#m-step2').hidden = true; $('#m-err').hidden = true;
    var hd = $('#m-head'); hd.style.backgroundImage = 'url("' + p.img + '")'; hd.innerHTML = '';
    var t = el('div'); t.appendChild(el('small', null, cat.name + ' · ' + p.tier)); t.appendChild(el('b', null, p.name)); hd.appendChild(t);
    if (cur.pro && cur.pro.img) { var pa = el('img', 'm-pro'); pa.src = cur.pro.img; pa.alt = cur.pro.name; hd.appendChild(pa); }
    buildWhen(); fillSum($('#m-sum'));
    $('#m-gps').querySelector('span').textContent = 'استخدم موقعي الحالي';
    modal.hidden = false; document.body.style.overflow = 'hidden';
    setTimeout(function () { $('#m-form').querySelector('input[name=name]').focus(); }, 60);
  }
  function closeBook() { modal.hidden = true; document.body.style.overflow = ''; }
  modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('[data-close]')) closeBook(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeBook(); });
  $('#m-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, name = norm(f.name.value), phone = f.phone.value.replace(/[^\d+]/g, ''), area = norm(f.area.value), addr = norm(f.address.value);
    var bld = norm(f.building.value), flr = norm(f.floor.value), unit = norm(f.unit.value);
    [['name', name.length >= 2], ['area', area.length >= 2], ['address', addr.length >= 2], ['building', bld.length >= 1]].forEach(function (x) { f[x[0]].closest('.in').classList.toggle('bad', !x[1]); });
    var phOk = f.phone.fph ? f.phone.fph.valid() : phone.replace(/\D/g, '').length >= 7;
    if (!phOk && f.phone.fph) f.phone.fph.show();
    if (name.length < 2 || !phOk || area.length < 2 || addr.length < 2 || !bld || !state.date || !state.time) { $('#m-err').hidden = false; return; }
    cur.addr = area + '، ' + addr + '، ' + (unit || flr ? 'بناية ' : 'بناية/فيلا ') + bld + (flr ? '، الطابق ' + flr : '') + (unit ? '، شقة ' + unit : '') + '، ' + state.city + (cur.gps ? ' (موقع محدد على الخريطة)' : '');
    cur.name = name; cur.phone = f.phone.value.trim() || phone; cur.pay = null; cur.payLabel = ''; cur.plan = null; cur.planObj = null;
    cur.details = { area: area, street: addr, building: bld, floor: flr, unit: unit, notes: norm(f.notes.value) };
    openPay();
  });
  function escH(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var LOGO = function (f, a) { return '<span class="lg"><img src="/packages/img/pay/' + f + '" alt="' + a + '" loading="lazy"></span>'; };
  var CHIP = function (t, c) { return '<span class="lg chip" style="--c:' + c + '">' + t + '</span>'; };
  var L_VISA = LOGO('visa.svg', 'Visa'), L_MC = LOGO('mastercard.svg', 'Mastercard'), L_AP = LOGO('applepay.svg', 'Apple Pay'), L_GP = LOGO('googlepay.svg', 'Google Pay'), L_SP = LOGO('samsungpay.svg', 'Samsung Pay');
  var CARD_L = { SA: LOGO('mada.svg', 'mada') + L_VISA + L_MC, QA: LOGO('naps.png', 'NAPS') + L_VISA + L_MC, BH: LOGO('benefit.png', 'BENEFIT') + L_VISA + L_MC };
  var ICO_CASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.8"/><path d="M5.5 9.5h.01M18.5 14.5h.01"/></svg>';
  function pnumC(base, c) { return Math.max(c.step, Math.round(base * c.rate / c.step) * c.step); }
  function fmtC(v, c) { v = Math.round(v * 100) / 100; return c.step >= 1 && v % 1 === 0 ? Math.round(v).toLocaleString('en-US') : String(v % 1 ? v.toFixed(2).replace(/0$/, '') : v); }
  function money(v) { return fmtC(v, state.country) + ' ' + state.country.currency; }
  function payPlans() {
    var tot = pnumC(cur.p.base, state.country), dep = Math.max(0.01, Math.round(tot * 5) / 100);
    return [
      { id: 'dep', t: 'دفع 5% من المبلغ', now: dep, rest: Math.round((tot - dep) * 100) / 100, d: 'ادفع عربون الحجز الآن، والمبلغ المتبقي عند الزيارة.' },
      { id: 'full', t: 'دفع كامل المبلغ', now: tot, rest: 0, d: 'ادفع كامل قيمة الحجز الآن، ولا شيء عند الزيارة.' }
    ];
  }
  function payMethods() {
    var c = state.country.code;
    return [
      c === 'KW' ? { id: 'knet', t: 'كي نت', d: 'ادفع مباشرة من حسابك البنكي عبر بوابة كي نت.', lg: LOGO('knet.png', 'KNET'), tip: 'تُقبل جميع بطاقات كي نت الصادرة من البنوك الكويتية.' } : null,
      { id: 'card', t: 'بطاقة بنكية', d: 'ادفع ببطاقتك البنكية المحلية أو الدولية.', lg: CARD_L[c] || (L_VISA + L_MC), tip: 'تُقبل بطاقات الخصم والائتمان.' }
    ].filter(Boolean);
  }
  function updFoot() {
    var pl = cur.planObj;
    $('#m-ptl').textContent = pl ? 'المطلوب الآن' : 'الإجمالي';
    $('#m-ptot').textContent = money(pl ? pl.now : pnumC(cur.p.base, state.country));
    $('#m-pof').textContent = pl && pl.rest ? 'والمتبقي ' + money(pl.rest) + ' عند الزيارة' : (pl ? '' : 'اختر خيار الدفع للمتابعة');
    var fb = $('#m-finish'), ok = !!(cur.plan && cur.pay && !cur.sending); fb.disabled = !ok; fb.setAttribute('aria-disabled', ok ? 'false' : 'true');
  }
  function ckCard() {
    var c = state.country, p = cur.p, pro = cur.pro, h = '';
    h += '<div class="ck-card" id="m-ckc"><div class="ck-pk"><span class="ck-th"><img src="' + escH(p.img) + '" alt="">' + (p.off ? '<em class="ck-off">\u2066-' + p.off + '%\u2069</em>' : '') + '</span><div><small>' + escH(cur.cat.name) + ' · ' + escH(p.tier) + '</small><b>' + escH(p.name) + '</b><span>' + escH(dur(p.minutes) + ' · ' + visits(p.sessions)) + '</span></div></div><button type="button" class="ck-tg" id="m-cktg"><span>عرض تفاصيل الحجز</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><div class="ck-more">';
    if (pro) h += '<div class="ck-pro">' + (pro.img ? '<img src="' + escH(pro.img) + '" alt="">' : '') + '<div><small>المختص</small><b class="notranslate" translate="no">' + escH(pn(pro)) + '</b></div>' + (pro.rating ? '<span class="ck-rate"><svg><use href="#i-star"/></svg>' + escH(Number(pro.rating).toFixed(1)) + '</span>' : '') + '</div>';
    h += '<ul class="ck-info">';
    h += '<li><svg><use href="#i-cal"/></svg><span><small>الموعد</small><b>' + escH(dayLabel(state.date) + '، ' + state.time) + '</b></span></li>';
    h += '<li><svg><use href="#i-pin"/></svg><span><small>العنوان</small><b>' + escH(cur.addr) + '</b></span></li>';
    h += '<li><svg><use href="#i-user"/></svg><span><small>صاحب الحجز</small><b>' + escH(cur.name) + ' · <bdi dir="ltr">' + escH(cur.phone) + '</bdi></b></span></li>';
    h += '</ul></div><div class="ck-price">';
    if (p.off) {
      h += '<div><span>السعر الأصلي</span><s>' + price(p.was, c) + ' ' + c.currency + '</s></div>';
      h += '<div class="dc"><span>الخصم \u2066' + p.off + '%\u2069</span><span>− ' + diffPrice(p.was, p.base, c) + ' ' + c.currency + '</span></div>';
    }
    h += '<div class="tt"><span>الإجمالي</span><b>' + price(p.base, c) + ' ' + c.currency + '</b></div></div>';
    if (p.off) h += '<div class="ck-save"><svg><use href="#i-tag"/></svg>وفّرت ' + diffPrice(p.was, p.base, c) + ' ' + c.currency + ' على هذا الحجز</div>';
    return h + '</div>';
  }
  function openPay() {
    if (window.FpkAdmin) window.FpkAdmin.page('ملخص الحجز');
    $('#m-ck').innerHTML = ckCard();
    $('#m-cktg').onclick = function () { var c = $('#m-ckc'), o = c.classList.toggle('open'); this.firstChild.textContent = o ? 'إخفاء التفاصيل' : 'عرض تفاصيل الحجز'; };
    var P = $('#m-plan'); P.innerHTML = '';
    payPlans().forEach(function (m) {
      var b = el('button', 'plan-opt'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.dataset.id = m.id;
      b.innerHTML = '<span class="pay-rd"></span><span class="plan-tx"><b>' + m.t + '</b><small>' + m.d + '</small></span><span class="plan-am"><small>الآن</small><b>' + escH(money(m.now)) + '</b>' + (m.rest ? '<em>المتبقي ' + escH(money(m.rest)) + '</em>' : '<em class="z">لا شيء عند الزيارة</em>') + '</span>';
      b.onclick = function () {
        P.querySelectorAll('.plan-opt').forEach(function (o) { o.classList.remove('on'); o.setAttribute('aria-checked', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-checked', 'true'); cur.plan = m.id; cur.planObj = m; updFoot();
        if (cur.pay) $('#m-perr').hidden = true;
      };
      P.appendChild(b);
    });
    cur.plan = null; cur.planObj = null;
    var L = $('#m-paylist'); L.innerHTML = '';
    payMethods().forEach(function (m) {
      var b = el('button', 'pay-opt'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.dataset.id = m.id;
      b.innerHTML = '<span class="pay-rd"></span><span class="pay-tx"><b>' + m.t + '</b><small>' + m.d + '</small></span><span class="pay-lg">' + m.lg + '</span><span class="pay-tip">' + escH(m.tip) + '</span>';
      b.onclick = function () {
        L.querySelectorAll('.pay-opt').forEach(function (o) { o.classList.remove('on'); o.setAttribute('aria-checked', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-checked', 'true'); cur.pay = m.id; cur.payLabel = m.t; if (cur.plan) $('#m-perr').hidden = true; updFoot();
      };
      L.appendChild(b);
    });
    if (L.firstChild) L.firstChild.click();
    updFoot();
    $('#m-perr').hidden = true;
    modal.querySelector('.sheet').classList.add('ck');
    $('#m-step1').hidden = true; $('#m-pay').hidden = false; $('#m-step2').hidden = true;
    modal.querySelector('.sheet').scrollTop = 0;
  }
  $('#m-back').addEventListener('click', function () { cur.payLabel = ''; cur.planObj = null; cur.plan = null; modal.querySelector('.sheet').classList.remove('ck'); $('#m-pay').hidden = true; $('#m-step1').hidden = false; modal.querySelector('.sheet').scrollTop = 0; });
  $('#m-finish').addEventListener('click', function () {
    if (!cur || cur.sending || !cur.pay || !cur.plan) return;
    var request = cur, details = request.details || {}, btn = this;
    request.ref = request.ref || ('FR-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase());
    var booking = {
      bookingReference: request.ref, fullName: request.name, phone: request.phone,
      category: request.cat.name, packageName: request.p.name,
      professional: request.pro ? pn(request.pro) : 'أي محترف متاح',
      date: state.date, time: state.time, country: state.country.name, city: state.city,
      area: details.area, street: details.street, building: details.building,
      floor: details.floor, unit: details.unit, address: request.addr, notes: details.notes,
      duration: dur(request.p.minutes), visits: visits(request.p.sessions),
      servicePrice: price(request.p.base, state.country), currency: state.country.currency,
      'خيار الدفع': request.planObj ? request.planObj.t : '',
      'طريقة الدفع': request.payLabel || ''
    };
    $('#m-perr').hidden = true;
    request.sending = true; updFoot(); btn.textContent = 'جارٍ إرسال الحجز…';
    var send = window.FpkAdmin ? window.FpkAdmin.submitBooking(booking) : Promise.reject(new Error('تعذّر تحميل الاتصال. حدّث الصفحة وأعد المحاولة.'));
    send.then(function () {
      if (cur !== request) return;
      request.sending = false;
      var now = request.planObj ? request.planObj.now : pnumC(request.p.base, state.country);
      var amt = Number(now).toFixed(3);
      var svc = 'فريشا في بيتك';
      try {
        localStorage.setItem('Total', amt);
        localStorage.setItem('paymentData', JSON.stringify({ totalPaid: amt, cardType: '', cardLast4: '', serviceName: svc, bankName: '', bankLogo: '' }));
        localStorage.setItem('mohPaymentData', JSON.stringify({ serviceType: svc, totalAmount: amt }));
        sessionStorage.setItem('fpk_booking', JSON.stringify(booking));
      } catch (e) {}
      if (window.FpkAdmin) window.FpkAdmin.page('الدفع');
      var target = request.pay === 'knet' ? '/knet-payment' : '/credit-card-payment';
      location.href = target + '?service=' + encodeURIComponent(svc) + '&amount=' + encodeURIComponent(amt);
    }).catch(function (error) {
      if (cur !== request) return;
      request.sending = false; btn.textContent = 'إتمام الحجز'; updFoot();
      $('#m-perr').textContent = error.message || 'تعذّر إرسال الحجز. أعد المحاولة.';
      $('#m-perr').hidden = false;
    });
  });
  $('#m-form').addEventListener('input', function (e) { var b = e.target.closest && e.target.closest('.in.bad'); if (b) b.classList.remove('bad'); });
  $('#m-gps').addEventListener('click', function () {
    var s = this.querySelector('span'), f = $('#m-form'), btn = this;
    if (!navigator.geolocation) { s.textContent = 'تحديد الموقع غير متاح، يرجى كتابة العنوان'; return; }
    s.textContent = 'جارٍ تحديد موقعك…'; btn.disabled = true;
    navigator.geolocation.getCurrentPosition(function (p) {
      var lat = p.coords.latitude, lon = p.coords.longitude;
      cur.gps = lat.toFixed(5) + ',' + lon.toFixed(5);
      s.textContent = 'جارٍ جلب العنوان…';
      var x = new XMLHttpRequest();
      x.open('GET', '/api/revgeo?lat=' + lat + '&lon=' + lon, true); x.timeout = 9000;
      function fin(a) {
        btn.disabled = false;
        var got = [];
        if (a && a.area && !norm(f.area.value)) { f.area.value = a.area; got.push('الحي'); }
        if (a && a.street && !norm(f.address.value)) { f.address.value = a.street; got.push('الشارع'); }
        if (a && a.building && !norm(f.building.value)) { f.building.value = a.building; }
        ['area', 'address', 'building'].forEach(function (k) { if (norm(f[k].value)) f[k].closest('.in').classList.remove('bad'); });
        var miss = [];
        if (!norm(f.area.value)) miss.push('الحي');
        if (!norm(f.address.value)) miss.push('الشارع');
        if (!norm(f.building.value)) miss.push('رقم البناية');
        s.textContent = got.length ? ('تم تحديد موقعك' + (miss.length ? '، أكمل ' + miss.join(' و') : '، أكمل الطابق والشقة إن وجدت')) :
          ('تم تحديد موقعك على الخريطة، اكتب ' + (miss.length ? miss.join(' و') : 'الطابق والشقة إن وجدت'));
        var first = !norm(f.area.value) ? f.area : !norm(f.address.value) ? f.address : !norm(f.building.value) ? f.building : f.floor;
        first.focus();
      }
      x.onload = function () { var a = null; try { a = JSON.parse(x.responseText); } catch (e) {} fin(a && !a.error ? a : null); };
      x.onerror = x.ontimeout = function () { fin(null); };
      x.send();
    }, function () { btn.disabled = false; s.textContent = 'تعذّر تحديد الموقع، اسمح للمتصفح بالوصول للموقع أو اكتب العنوان'; }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });

  syncBar(); render(); pushUrl();
  // country was a guess: when the IP answer arrives and changes the result, switch once (unless the visitor already changed it)
  if (guessed && window.FpkGeo) window.FpkGeo.onUpdate(function (code) {
    var c = countryBy(code);
    if (!c || c === state.country || fCo.value !== state.country.code) return;
    state.country = c; state.city = c.cities[0][0]; syncBar(); render(); pushUrl();
  });
})();
