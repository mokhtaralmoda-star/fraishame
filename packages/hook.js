/* Search hook: captures category / location / time from the homepage search bar
   and sends the visitor to /ar/packages/ instead of the original search. */
(function () {
  'use strict';
  var KEY = 'fpk_sel';
  var CATS = ['الشعر', 'أظافر', 'إزالة الشعر', 'الحواجب والرموش', 'العناية بالوجه والبشرة', 'مساج وتدليك', 'مكياج', 'المنتجعات الطبية والتجميل', 'الحلاقون', 'منتجع صحي وساونا', 'تسمير البشرة', 'علاجات الجسم', 'الوشم والثقب', 'العقل والجسم', 'أسنان', 'طبي', 'الحيوانات الأليفة', 'اللياقة البدنية والتدريب', 'يوغا وتمارين بيلاتس', 'التعافي', 'خدمات أخرى', 'عمالة منزلية', 'التمريض ورعاية كبار السن', 'البستنة والحدائق', 'غسيل السجاد وتنظيف الأثاث', 'كشف تسريبات المياه وصيانتها', 'خدمات الكهرباء'];
  var CITIES = {
    'الإمارات': ['دبي', 'أبوظبي', 'الشارقة', 'عجمان', 'العين', 'رأس الخيمة', 'الفجيرة'],
    'السعودية': ['الرياض', 'جدة', 'الدمام', 'الخبر', 'مكة المكرمة', 'المدينة المنورة'],
    'قطر': ['الدوحة', 'لوسيل', 'الريان', 'الوكرة'],
    'الكويت': ['مدينة الكويت', 'السالمية', 'حولي', 'الفروانية', 'الجهراء'],
    'البحرين': ['المنامة', 'السيف', 'المحرق', 'الرفاع'],
    'عُمان': ['مسقط', 'صلالة', 'صحار', 'نزوى'],
    'الأردن': ['عمّان', 'إربد', 'الزرقاء', 'العقبة'],
    'لبنان': ['بيروت', 'جونية', 'طرابلس', 'صيدا'],
    'تركيا': ['إسطنبول', 'أنقرة', 'إزمير', 'أنطاليا', 'بورصة']
  };
  var COUNTS = {"الشعر": 14, "أظافر": 6, "إزالة الشعر": 11, "الحواجب والرموش": 6, "العناية بالوجه والبشرة": 6, "مساج وتدليك": 12, "مكياج": 11, "المنتجعات الطبية والتجميل": 9, "الحلاقون": 9, "منتجع صحي وساونا": 8, "تسمير البشرة": 10, "علاجات الجسم": 12, "الوشم والثقب": 16, "العقل والجسم": 6, "أسنان": 7, "طبي": 11, "الحيوانات الأليفة": 8, "اللياقة البدنية والتدريب": 6, "يوغا وتمارين بيلاتس": 11, "التعافي": 9, "خدمات أخرى": 7, "عمالة منزلية": 8, "التمريض ورعاية كبار السن": 8, "البستنة والحدائق": 7, "غسيل السجاد وتنظيف الأثاث": 7, "كشف تسريبات المياه وصيانتها": 13, "خدمات الكهرباء": 7};
  var TOTAL = 245;
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function load() { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var sel = load();
  // a fresh homepage visit starts clean
  if (/^\/(ar\/?)?$/.test(location.pathname)) { sel = {}; save(sel); }

  function norm(t) { return (t || '').replace(/\s+/g, ' ').trim(); }
  function matchCat(text) {
    text = norm(text);
    if (!text) return '';
    if (text.indexOf('جميع العلاجات') === 0) return 'all';
    for (var i = 0; i < CATS.length; i++) if (text === CATS[i] || text.indexOf(CATS[i]) === 0) return CATS[i];
    for (i = 0; i < CATS.length; i++) if (text.indexOf(CATS[i]) !== -1) return CATS[i];
    return '';
  }
  function q(s, root) { return (root || document).querySelector(s); }
  function qa(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function isVisible(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function visibleOne(sels) {
    var all = qa(sels);
    for (var i = 0; i < all.length; i++) if (isVisible(all[i])) return all[i];
    return all[0] || null;
  }
  function treatInput() { return visibleOne('input[data-qa="venue-treatment-search-input"]'); }
  function locInput() { return visibleOne('input[data-qa="location-search-input"]'); }
  function timeInput() { return visibleOne('input[placeholder="أي وقت"], input[data-fpk-time]'); }

  function setShown(input, text) {
    if (!input) return;
    try {
      var setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, '');
    } catch (e) {}
    input.setAttribute('placeholder', text);
    input.style.setProperty('--fpk', '1');
    input.classList.add('fpk-filled');
  }

  /* ---------- styles for our popovers ---------- */
  function css() {
    if (q('#fpk-css')) return;
    var st = document.createElement('style');
    st.id = 'fpk-css';
    st.textContent = '' +
      '.fpk-filled::placeholder{color:#0d1619!important;opacity:1!important;font-weight:600}' +
      '#fpk-ov{position:fixed;inset:0;background:rgba(13,22,25,.45);z-index:2147483000;display:flex;align-items:flex-start;justify-content:center;padding:90px 16px 16px;direction:var(--fpk-dir,rtl);font-family:inherit}' +
      '#fpk-ov .fpk-box{background:#fff;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.25);width:100%;max-width:560px;max-height:calc(100vh - 120px);overflow:auto;padding:22px;color:#0d1619}' +
      '#fpk-ov h3{margin:0 0 14px;font-size:20px;font-weight:700;display:flex;justify-content:space-between;align-items:center}' +
      '#fpk-ov .fpk-x{border:0;background:#f2f2f2;width:36px;height:36px;border-radius:50%;font-size:18px;cursor:pointer}' +
      '#fpk-ov .fpk-sub{font-size:13px;color:#6b6b6b;margin:14px 0 8px;font-weight:600}' +
      '#fpk-ov .fpk-row{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;scrollbar-width:thin}' +
      '#fpk-ov .fpk-wrap{display:flex;flex-wrap:wrap;gap:8px}' +
      '#fpk-ov .fpk-chip{flex:0 0 auto;border:1px solid #e5e5e5;background:#fff;border-radius:999px;padding:9px 14px;font:inherit;font-size:14px;cursor:pointer;color:#0d1619}' +
      '#fpk-ov .fpk-day{border-radius:14px;padding:8px 12px;text-align:center;min-width:64px;line-height:1.35}' +
      '#fpk-ov .fpk-day b{display:block;font-size:18px}' +
      '#fpk-ov .fpk-chip:hover{border-color:#a7865a}' +
      '#fpk-ov .fpk-chip.on{background:#0d1619;color:#fff;border-color:#0d1619}' +
      '#fpk-ov .fpk-go{margin-top:18px;width:100%;border:0;background:#0d1619;color:#fff;border-radius:999px;padding:14px;font:inherit;font-size:16px;font-weight:700;cursor:pointer}' +
      '#fpk-ov input.fpk-txt{width:100%;box-sizing:border-box;border:1px solid #e5e5e5;border-radius:12px;padding:12px 14px;font:inherit;font-size:15px;outline:none}' +
      '#fpk-ov input.fpk-txt:focus{border-color:#a7865a}' +
      '#fpk-ov .fpk-city{display:flex;justify-content:space-between;width:100%;border:0;border-bottom:1px solid #f0f0f0;background:none;padding:12px 4px;font:inherit;font-size:15px;cursor:pointer;text-align:right;color:#0d1619}' +
      '#fpk-ov .fpk-city small{color:#8a8a8a}' +
      '#fpk-ov .fpk-city:hover{background:#faf6f0}' +
      '#fpk-ov .fpk-city.on{background:#f6f1e9;font-weight:700}' +
      '#fpk-ov .fpk-cats{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '#fpk-ov .fpk-cat{display:flex;align-items:center;gap:10px;border:1px solid #ece6dd;background:#fff;border-radius:12px;padding:8px;cursor:pointer;text-align:right;font:inherit;color:#141414}' +
      '#fpk-ov .fpk-cat:hover,#fpk-ov .fpk-cat.on{border-color:#a7865a;background:#faf6f0}' +
      '#fpk-ov .fpk-th{width:44px;height:44px;border-radius:9px;background:#eee8df center/cover;flex:0 0 auto}' +
      '#fpk-ov .fpk-cn{flex:1;font-size:14px;font-weight:600;line-height:1.35}' +
      '#fpk-ov .fpk-cat small{font-size:11px;color:#8a837a;white-space:nowrap}' +
      '#fpk-ov .fpk-opt{display:flex;align-items:center;gap:14px;width:100%;border:1px solid #ece6dd;background:#fff;border-radius:14px;padding:14px 16px;margin-bottom:10px;cursor:pointer;text-align:right;font:inherit;color:#141414}' +
      '#fpk-ov .fpk-opt:hover{border-color:#a7865a;background:#faf6f0}' +
      '#fpk-ov .fpk-opt i{width:42px;height:42px;border-radius:50%;background:#f3ece2;color:#7d6239;display:grid;place-items:center;flex:0 0 auto}' +
      '#fpk-ov .fpk-opt b{display:block;font-size:16px}' +
      '#fpk-ov .fpk-opt small{display:block;font-size:13px;color:#8a837a}' +
      '#fpk-ov .fpk-msg{font-size:13px;color:#9a3b2f;background:#fbf0ee;border-radius:10px;padding:10px 12px;margin:4px 0 10px}' +
      '#fpk-ov .fpk-back{border:0;background:none;color:#7d6239;font:inherit;font-weight:700;cursor:pointer;padding:0 0 8px}' +
      '#fpk-ov .fpk-list{max-height:300px;overflow:auto;margin-top:6px}' +
      '@media(max-width:560px){#fpk-ov .fpk-cats{grid-template-columns:1fr}}';
    document.head.appendChild(st);
  }
  function closeOv() { var o = q('#fpk-ov'); if (o) o.remove(); }
  function openOv(title) {
    css(); closeOv();
    var ov = document.createElement('div');
    ov.id = 'fpk-ov';
    ov.innerHTML = '<div class="fpk-box" role="dialog" aria-modal="true"><h3><span></span><button type="button" class="fpk-x" aria-label="إغلاق">✕</button></h3><div class="fpk-body"></div></div>';
    ov.querySelector('h3 span').textContent = title;
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) closeOv(); });
    ov.querySelector('.fpk-x').addEventListener('click', closeOv);
    ['click', 'mousedown', 'pointerdown', 'keydown', 'focusin'].forEach(function (t) {
      ov.addEventListener(t, function (e) { e.stopPropagation(); });
    });
    document.body.appendChild(ov);
    return ov.querySelector('.fpk-body');
  }

  /* ---------- time picker ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function timeLabel(s) {
    if (!s || !s.date) return 'أي وقت';
    var d = new Date(s.date + 'T00:00:00');
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var diff = Math.round((d - t) / 864e5);
    var day = diff === 0 ? 'اليوم' : diff === 1 ? 'غداً' : DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
    return day + (s.time ? ' - ' + s.time : '');
  }
  function openTime() {
    var body = openOv('اختر الوقت');
    var cur = { date: sel.date || '', time: sel.time || '' };
    var html = '<div class="fpk-sub">اليوم</div><div class="fpk-row fpk-days"></div><div class="fpk-sub">الساعة</div><div class="fpk-wrap fpk-times"></div><button type="button" class="fpk-go">تم</button>';
    body.innerHTML = html;
    var days = body.querySelector('.fpk-days'), times = body.querySelector('.fpk-times');
    var any = document.createElement('button');
    any.type = 'button'; any.className = 'fpk-chip fpk-day' + (!cur.date ? ' on' : '');
    any.innerHTML = '<span>أي</span><b>وقت</b>';
    any.onclick = function () { cur = { date: '', time: '' }; paint(); };
    days.appendChild(any);
    for (var i = 0; i < 21; i++) {
      var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i);
      var iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'fpk-chip fpk-day'; b.dataset.date = iso;
      b.innerHTML = '<span>' + (i === 0 ? 'اليوم' : i === 1 ? 'غداً' : DAYS[d.getDay()]) + '</span><b>' + d.getDate() + '</b><span>' + MONTHS[d.getMonth()] + '</span>';
      b.onclick = (function (v) { return function () { cur.date = v; paint(); }; })(iso);
      days.appendChild(b);
    }
    var slots = ['أي ساعة'];
    for (var h = 9; h <= 22; h++) { slots.push(pad(h) + ':00'); if (h < 22) slots.push(pad(h) + ':30'); }
    slots.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'fpk-chip'; b.dataset.time = s === 'أي ساعة' ? '' : s; b.textContent = s;
      b.onclick = function () { if (!cur.date) cur.date = days.children[1].dataset.date; cur.time = b.dataset.time; paint(); };
      times.appendChild(b);
    });
    function paint() {
      qa('.fpk-day', days).forEach(function (b) { b.classList.toggle('on', (b.dataset.date || '') === cur.date); });
      qa('.fpk-chip', times).forEach(function (b) { b.classList.toggle('on', !!cur.date && b.dataset.time === cur.time); });
    }
    paint();
    body.querySelector('.fpk-go').onclick = function () {
      sel.date = cur.date; sel.time = cur.time; save(sel);
      setShown(timeInput(), timeLabel(sel));
      closeOv();
    };
  }

  /* ---------- location picker ---------- */
  var IDS = ['hair','nails','hair-removal','brows-lashes','face-skin','massage','makeup','medspa','barber','spa-sauna','tanning','body','tattoo-piercing','mind-body','dental','medical','pets','fitness','yoga-pilates','recovery','other','domestic','nursing','gardening','carpet-cleaning','leak-detection','electrical'];
  function openCat() {
    var body = openOv('اختر التصنيف');
    body.innerHTML = '<div class="fpk-cats"></div>';
    var box = body.querySelector('.fpk-cats');
    ['all'].concat(CATS).forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'fpk-cat' + ((sel.cat || 'all') === c ? ' on' : '');
      var im = document.createElement('span'); im.className = 'fpk-th';
      im.style.backgroundImage = 'url(/packages/img/' + (i ? IDS[i - 1] : 'massage') + '/thumb.webp)';
      var tx = document.createElement('span'); tx.className = 'fpk-cn'; tx.textContent = c === 'all' ? 'جميع التصنيفات' : c;
      b.appendChild(im); b.appendChild(tx);
      b.onclick = function () {
        sel.cat = c; save(sel);
        setShown(treatInput(), c === 'all' ? 'جميع العلاجات' : c);
        closeOv();
      };
      box.appendChild(b);
    });
  }

  var GEO = {
    'دبي': [25.2048, 55.2708], 'أبوظبي': [24.4539, 54.3773], 'الشارقة': [25.3463, 55.4209], 'عجمان': [25.4052, 55.5136], 'العين': [24.2075, 55.7447], 'رأس الخيمة': [25.8007, 55.9762], 'الفجيرة': [25.1288, 56.3265],
    'الرياض': [24.7136, 46.6753], 'جدة': [21.4858, 39.1925], 'الدمام': [26.4207, 50.0888], 'الخبر': [26.2172, 50.1971], 'مكة المكرمة': [21.3891, 39.8579], 'المدينة المنورة': [24.5247, 39.5692],
    'الدوحة': [25.2854, 51.531], 'لوسيل': [25.4207, 51.4904], 'الريان': [25.2919, 51.4244], 'الوكرة': [25.1715, 51.6034],
    'مدينة الكويت': [29.3759, 47.9774], 'السالمية': [29.3339, 48.0761], 'حولي': [29.3328, 48.0286], 'الفروانية': [29.2775, 47.9586], 'الجهراء': [29.3375, 47.6581],
    'المنامة': [26.2235, 50.5876], 'السيف': [26.2361, 50.5327], 'المحرق': [26.2572, 50.6119], 'الرفاع': [26.13, 50.555],
    'مسقط': [23.588, 58.3829], 'صلالة': [17.0151, 54.0924], 'صحار': [24.3643, 56.7468], 'نزوى': [22.9333, 57.5333],
    'عمّان': [31.9539, 35.9106], 'إربد': [32.5556, 35.85], 'الزرقاء': [32.0728, 36.088], 'العقبة': [29.532, 35.0063],
    'بيروت': [33.8938, 35.5018], 'جونية': [33.9808, 35.6178], 'طرابلس': [34.4367, 35.8497], 'صيدا': [33.5571, 35.3729],
    'إسطنبول': [41.0082, 28.9784], 'أنقرة': [39.9334, 32.8597], 'إزمير': [38.4237, 27.1428], 'أنطاليا': [36.8969, 30.7133], 'بورصة': [40.1885, 29.061]
  };
  var TZC = { 'Asia/Dubai': 'الإمارات', 'Asia/Riyadh': 'السعودية', 'Asia/Qatar': 'قطر', 'Asia/Kuwait': 'الكويت', 'Asia/Bahrain': 'البحرين', 'Asia/Muscat': 'عُمان', 'Asia/Amman': 'الأردن', 'Asia/Beirut': 'لبنان', 'Europe/Istanbul': 'تركيا', 'Asia/Istanbul': 'تركيا' };
  function visitorCountry() {
    if (sel.country && CITIES[sel.country]) return sel.country;
    var NM = { AE: 'الإمارات', SA: 'السعودية', QA: 'قطر', KW: 'الكويت', BH: 'البحرين', OM: 'عُمان', JO: 'الأردن', LB: 'لبنان', TR: 'تركيا' };
    if (window.FpkGeo && NM[window.FpkGeo.code()]) return NM[window.FpkGeo.code()];
    try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (TZC[tz]) return TZC[tz]; } catch (e) {}
    return 'الإمارات';
  }
  function countryOf(city) { for (var c in CITIES) if (CITIES[c].indexOf(city) !== -1) return c; return ''; }
  function nearestCity(lat, lng) {
    var best = '', bd = 1e9;
    for (var k in GEO) { var d = Math.pow(GEO[k][0] - lat, 2) + Math.pow(GEO[k][1] - lng, 2); if (d < bd) { bd = d; best = k; } }
    return bd < 9 ? best : ''; // ~300 km
  }
  var PIN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/></svg>';
  var EDIT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>';
  function openLoc() {
    var body = openOv('الموقع');
    function pick(city, country, viaGps) {
      sel.city = city; sel.country = country; sel.loc = city + '، ' + country; if (!viaGps) sel.gps = '';
      save(sel); setShown(locInput(), viaGps ? city + '، ' + country + ' (موقعي الحالي)' : sel.loc); closeOv();
    }
    function step1(msg) {
      body.innerHTML = '<button type="button" class="fpk-opt fpk-gps"><i>' + PIN + '</i><span><b>موقعي الحالي</b><small>تحديد موقعك تلقائياً</small></span></button>' +
        '<button type="button" class="fpk-opt fpk-other"><i>' + EDIT + '</i><span><b>إدخال موقع آخر</b><small>اختر مدينتك من القائمة</small></span></button>' +
        (msg ? '<p class="fpk-msg"></p>' : '');
      if (msg) body.querySelector('.fpk-msg').textContent = msg;
      body.querySelector('.fpk-other').onclick = function () { step2(visitorCountry()); };
      body.querySelector('.fpk-gps').onclick = function () {
        var sm = this.querySelector('small');
        if (!navigator.geolocation) { step1('المتصفح لا يدعم تحديد الموقع، اختر «إدخال موقع آخر».'); return; }
        sm.textContent = 'جارٍ تحديد موقعك…';
        navigator.geolocation.getCurrentPosition(function (p) {
          var lat = p.coords.latitude, lng = p.coords.longitude, city = nearestCity(lat, lng);
          sel.gps = lat.toFixed(4) + ',' + lng.toFixed(4);
          if (city) { pick(city, countryOf(city), true); }
          else { save(sel); step2(visitorCountry(), 'موقعك خارج مناطق الخدمة الحالية، اختر أقرب مدينة لك.'); }
        }, function () { step1('لم نتمكن من تحديد موقعك. اسمح للمتصفح بالوصول للموقع أو اختر «إدخال موقع آخر».'); }, { timeout: 12000, maximumAge: 600000 });
      };
    }
    function step2(country, note) {
      body.innerHTML = '<button type="button" class="fpk-back">› رجوع</button>' + (note ? '<p class="fpk-msg"></p>' : '') +
        '<div class="fpk-sub">المدن في <b class="fpk-cname"></b></div><input class="fpk-txt" type="text" placeholder="ابحث عن مدينة" autocomplete="off"><div class="fpk-list"></div>' +
        '<div class="fpk-sub">دولة أخرى؟</div><div class="fpk-wrap fpk-cos"></div>';
      if (note) body.querySelector('.fpk-msg').textContent = note;
      body.querySelector('.fpk-cname').textContent = country;
      body.querySelector('.fpk-back').onclick = function () { step1(); };
      var list = body.querySelector('.fpk-list'), txt = body.querySelector('.fpk-txt');
      function render(f) {
        list.innerHTML = '';
        CITIES[country].forEach(function (city) {
          if (f && city.indexOf(f) === -1) return;
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'fpk-city' + (sel.city === city ? ' on' : '');
          b.innerHTML = '<span></span><small></small>';
          b.firstChild.textContent = city; b.lastChild.textContent = country;
          b.onclick = function () { pick(city, country); };
          list.appendChild(b);
        });
        if (!list.children.length) { var e = document.createElement('p'); e.className = 'fpk-msg'; e.textContent = 'لا توجد مدينة بهذا الاسم.'; list.appendChild(e); }
      }
      render('');
      txt.addEventListener('input', function () { render(norm(txt.value)); });
      var cos = body.querySelector('.fpk-cos');
      Object.keys(CITIES).forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'fpk-chip' + (c === country ? ' on' : ''); b.textContent = c;
        b.onclick = function () { step2(c); };
        cos.appendChild(b);
      });
      setTimeout(function () { txt.focus(); }, 30);
    }
    step1();
  }

  /* ---------- go to packages ---------- */
  function goPackages() {
    var li = locInput();
    if (li && norm(li.value) && norm(li.value) !== sel.loc) { sel.loc = norm(li.value); sel.city = ''; sel.country = ''; }
    save(sel);
    var p = new URLSearchParams();
    p.set('cat', sel.cat || 'all');
    if (sel.city) p.set('city', sel.city);
    if (sel.country) p.set('country', sel.country);
    if (sel.loc && !sel.city) p.set('loc', sel.loc);
    if (sel.gps) p.set('gps', sel.gps);
    if (sel.date) p.set('date', sel.date);
    if (sel.time) p.set('time', sel.time);
    location.assign('/ar/packages/?' + p.toString());
  }

  function within(el, sels) { return el && el.closest ? el.closest(sels) : null; }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (within(t, '#fpk-ov')) return;
    // search buttons
    if (within(t, '[data-qa^="search-button"], button[type="submit"][data-qa*="search"]')) {
      e.preventDefault(); e.stopImmediatePropagation();
      goPackages();
      return;
    }
  }, true);

  // time and location fields open our own pickers
  function fieldHandler(e) {
    var t = e.target;
    if (within(t, '#fpk-ov')) return;
    if (t && t.matches && t.matches('input[data-qa="venue-treatment-search-input"]')) {
      e.preventDefault(); e.stopImmediatePropagation();
      t.blur();
      if (e.type === 'click' || e.type === 'focusin') { if (!q('#fpk-ov')) openCat(); }
      return;
    }
    if (t && t.matches && t.matches('input[placeholder="أي وقت"], input.fpk-time')) {
      e.preventDefault(); e.stopImmediatePropagation();
      t.classList.add('fpk-time'); t.blur();
      if (e.type === 'click' || e.type === 'focusin') { if (!q('#fpk-ov')) openTime(); }
      return;
    }
    if (t && t.matches && t.matches('input[data-qa="location-search-input"]')) {
      e.preventDefault(); e.stopImmediatePropagation();
      t.blur();
      if (e.type === 'click' || e.type === 'focusin') { if (!q('#fpk-ov')) openLoc(); }
    }
  }
  ['pointerdown', 'mousedown', 'touchstart', 'click', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, fieldHandler, true);
  });

  // Enter inside the treatment field = search
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && within(e.target, 'input[data-qa="venue-treatment-search-input"]')) {
      e.preventDefault(); e.stopImmediatePropagation(); goPackages();
    }
  }, true);
  document.addEventListener('submit', function (e) {
    if (within(e.target, 'form') && q('input[data-qa="venue-treatment-search-input"]', e.target)) {
      e.preventDefault(); e.stopImmediatePropagation(); goPackages();
    }
  }, true);
})();

/* Hide the "switch to your preferred language" toast so the site stays Arabic. */
(function () {
  'use strict';
  var RX = /لغتك المفضلة|preferred language/i;
  function kill(root) {
    var list = (root && root.querySelectorAll) ? root.querySelectorAll('[role="status"]') : [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (RX.test(s.textContent || '')) {
        var box = s.parentElement || s;
        box.style.setProperty('display', 'none', 'important');
        s.style.setProperty('display', 'none', 'important');
      }
    }
  }
  function start() {
    kill(document);
    new MutationObserver(function () { kill(document); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

/* Homepage: remove the hero "download app" button and add our «جديدنا» section in its place. */
(function () {
  'use strict';
  var st = document.createElement('style');
  st.textContent = '[data-qa="get-app"]{display:none!important}' +
    '#fpk-new-sec{align-self:stretch;margin-inline:calc(50% - min(50vw, 720px) + 20px);margin-top:8px;text-align:start}' +
    '@media (min-width:768px){#fpk-new-sec{margin-inline:calc(50% - min(50vw, 720px) + 32px)}}' +
    '#fpk-new-sec h2{margin:0}' +
    '#fpk-new{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px;margin-top:4px}' +
    '@media (max-width:1200px){#fpk-new{grid-template-columns:repeat(3,minmax(0,1fr))}}' +
    '@media (max-width:700px){#fpk-new{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}}' +
    'a.fpk-nc{cursor:pointer}.fpk-nc{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;text-decoration:none;color:#141414;border-radius:20px;overflow:hidden;padding:18px 14px 18px;min-height:300px;background:linear-gradient(160deg,var(--c1),var(--c2));box-shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px rgba(20,20,40,.06);transition:transform .25s ease,box-shadow .25s ease;isolation:isolate}' +
    '.fpk-nc:hover{transform:translateY(-4px);box-shadow:0 2px 4px rgba(0,0,0,.05),0 16px 36px rgba(20,20,40,.12)}' +
    '.fpk-nc .fpk-ni{position:relative;width:100%;height:220px;display:flex;align-items:flex-end;justify-content:center}' +
    '.fpk-nc img{max-height:220px;max-width:100%;object-fit:contain;animation:fpkFloat 3.4s ease-in-out infinite;animation-delay:var(--d,0s);filter:drop-shadow(0 14px 14px rgba(0,0,0,.14));will-change:transform}' +
    '.fpk-nc .fpk-sh{position:absolute;bottom:2px;left:50%;width:46%;height:12px;margin-left:-23%;border-radius:50%;background:rgba(0,0,0,.10);filter:blur(4px);animation:fpkShadow 3.4s ease-in-out infinite;animation-delay:var(--d,0s);z-index:-1}' +
    '.fpk-nc b{display:block;margin-top:14px;font-size:17px;font-weight:700;text-align:center;line-height:1.35}' +
    '.fpk-nc i{position:absolute;font-style:normal;font-weight:700;color:var(--plus);opacity:.55;font-size:22px;animation:fpkTw 4s ease-in-out infinite;z-index:-1}' +
    '.fpk-nc i:nth-of-type(1){top:16px;inset-inline-start:18px}.fpk-nc i:nth-of-type(2){top:70px;inset-inline-end:16px;font-size:16px;animation-delay:1.2s}.fpk-nc i:nth-of-type(3){top:150px;inset-inline-start:26px;font-size:14px;animation-delay:2.1s}' +
    '@keyframes fpkFloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-12px) rotate(-1.5deg)}}' +
    '@keyframes fpkShadow{0%,100%{transform:scaleX(1);opacity:1}50%{transform:scaleX(.78);opacity:.6}}' +
    '@keyframes fpkTw{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.25);opacity:.25}}' +
    '@media (max-width:600px){.fpk-nc{min-height:230px;padding:12px 10px 14px}.fpk-nc .fpk-ni{height:160px}.fpk-nc img{max-height:160px}.fpk-nc b{font-size:14.5px;margin-top:10px}}' +
    '@media (prefers-reduced-motion:reduce){.fpk-nc img,.fpk-nc .fpk-sh,.fpk-nc i{animation:none}}';
  var NEW = [
    { k: 'maid', cat: 'domestic', t: 'عمالة منزلية', c1: '#fff4ec', c2: '#ffe3d1', plus: '#f08a4b' },
    { k: 'nurse', cat: 'nursing', t: 'التمريض ورعاية كبار السن', c1: '#eef7ff', c2: '#d9ecff', plus: '#3aa76d' },
    { k: 'gardener', cat: 'gardening', t: 'البستنة والحدائق', c1: '#f0faea', c2: '#dcf2cf', plus: '#4f9d2d' },
    { k: 'cleaning', cat: 'carpet-cleaning', t: 'غسيل السجاد وتنظيف الأثاث', c1: '#f1f0ff', c2: '#e0ddff', plus: '#6b5cd6' },
    { k: 'leak', cat: 'leak-detection', t: 'كشف تسريبات المياه وصيانتها', c1: '#eafaf9', c2: '#d2f1ef', plus: '#1f9bb0' },
    { k: 'electric', cat: 'electrical', t: 'خدمات الكهرباء', c1: '#fffbe6', c2: '#fff0b8', plus: '#e0a800' }
  ];
  function cardsHtml() {
    return NEW.map(function (x, i) {
      var tag = x.cat ? 'a' : 'div';
      return '<' + tag + (x.cat ? ' href="/ar/packages/?cat=' + x.cat + '" data-cat="' + x.cat + '"' : '') + ' class="fpk-nc" style="--c1:' + x.c1 + ';--c2:' + x.c2 + ';--plus:' + x.plus + ';--d:' + (i * 0.45) + 's"><i>+</i><i>+</i><i>+</i>' +
        '<div class="fpk-ni"><span class="fpk-sh"></span><img src="/packages/img/new/' + x.k + '.webp" alt="' + x.t + '" decoding="async"></div><b>' + x.t + '</b></' + tag + '>';
    }).join('');
  }
  (document.head || document.documentElement).appendChild(st);
  function ensure() {
    if (!/^\/(ar\/?)?$/.test(location.pathname)) return;
    if (document.getElementById('fpk-new-sec')) return;
    var btn = document.querySelector('[data-qa="get-app"]');
    if (!btn) return;
    var wrap = btn.parentElement; // span around the button, direct child of the hero column
    if (!wrap || !wrap.parentElement) return;
    var sec = document.createElement('section');
    sec.id = 'fpk-new-sec';
    sec.innerHTML = '<h2 class="textStyle_header.s.semibold laptop:textStyle_header.l.semibold mbe_150 laptop:mbe_300">جديدنا</h2><div id="fpk-new">' + cardsHtml() + '</div>';
    wrap.parentElement.insertBefore(sec, wrap.nextSibling);
  }
  function hydrated() {
    if (!document.querySelector('script[src*="/_next/"]')) return true; // static homepage (no React)
    var btn = document.querySelector('[data-qa="get-app"]');
    if (!btn) return false;
    for (var k in btn) if (k.indexOf('__reactProps') === 0 || k.indexOf('__reactFiber') === 0) return true;
    return false;
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a.fpk-nc[data-cat]') : null;
    if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var q = new URLSearchParams(); q.set('cat', a.getAttribute('data-cat'));
    try {
      var sv = JSON.parse(sessionStorage.getItem('fpk_sel') || '{}');
      if (sv.city) q.set('city', sv.city);
      if (sv.country) q.set('country', sv.country);
      if (sv.gps) q.set('gps', sv.gps);
      if (sv.date) q.set('date', sv.date);
      if (sv.time) q.set('time', sv.time);
    } catch (er) {}
    location.assign('/ar/packages/?' + q.toString());
  }, true);
  function start() {
    var tries = 0;
    (function wait() {
      if (hydrated() || tries++ > 60) {
        setTimeout(function () {
          ensure();
          var t = 0;
          new MutationObserver(function () { clearTimeout(t); t = setTimeout(ensure, 150); }).observe(document.body, { childList: true, subtree: true });
        }, 400);
      } else setTimeout(wait, 250);
    })();
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
/* Homepage: replace Fresha venue carousels («توصياتنا», «جديد على فريشا», ...) with our own packages. */
(function () {
  'use strict';
  if (!/^\/(ar\/?)?$/.test(location.pathname)) return;
  var RX = /توصياتنا|جديد على فريشا|رائج|الأكثر رواج|موصى به|Recommended|New to Fresha|Trending/i;
  var REVIEWS = /^(التعليقات|Reviews)$/i;
  var REC = [['massage', 'massage-2'], ['hair', 'hair-2'], ['makeup', 'makeup-3'], ['nails', 'nails-2'], ['domestic', 'domestic-1'], ['face-skin', 'face-skin-2'], ['barber', 'barber-2'], ['nursing', 'nursing-1'], ['brows-lashes', 'brows-lashes-2'], ['carpet-cleaning', 'carpet-cleaning-2'], ['spa-sauna', 'spa-sauna-2'], ['medical', 'medical-3']];
  var NEW = [['leak-detection', 'leak-detection-8'], ['domestic', 'domestic-4'], ['nursing', 'nursing-4'], ['hair', 'tier:باقة الصبغة'], ['gardening', 1], ['leak-detection', 'leak-detection-10'], ['electrical', 0], ['tattoo-piercing', 'tier:باقة الوشم الدائم'], ['carpet-cleaning', 3], ['domestic', 'domestic-8'], ['leak-detection', 'leak-detection-13'], ['nursing', 'nursing-8']];
  var st = document.createElement('style');
  st.textContent =
    '.fpk-hid{display:none!important}' +
    '#fpk-rec-wrap{padding-inline:20px;max-width:1440px;margin:0 auto;box-sizing:border-box}' +
    '@media (min-width:768px){#fpk-rec-wrap{padding-inline:32px}}' +
    '.fpk-rsec{margin:40px 0 8px;position:relative}' +
    '.fpk-rsec h2{margin:0 0 20px;font-size:24px;font-weight:600;color:#141414}' +
    '@media (min-width:1024px){.fpk-rsec h2{font-size:32px;margin-bottom:24px}}' +
    '.fpk-rrow{display:flex;gap:20px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:4px 2px 12px;scroll-behavior:smooth}' +
    '.fpk-rrow::-webkit-scrollbar{display:none}' +
    'a.fpk-rc{flex:0 0 calc((100% - 60px)/4);min-width:250px;scroll-snap-align:start;text-decoration:none;color:#141414;display:flex;flex-direction:column}' +
    '@media (max-width:1024px){a.fpk-rc{flex-basis:calc((100% - 40px)/3)}}@media (max-width:700px){a.fpk-rc{flex-basis:78%;min-width:0}}' +
    '.fpk-ri{position:relative;border-radius:12px;overflow:hidden;aspect-ratio:3/2;background:#f2f2f2}' +
    '.fpk-ri img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .35s ease}' +
    'a.fpk-rc:hover .fpk-ri img{transform:scale(1.04)}' +
    '.fpk-rb{position:absolute;top:12px;inset-inline-end:12px;background:#fff;color:#141414;font-size:13px;font-weight:600;padding:4px 10px;border-radius:999px;box-shadow:0 1px 3px rgba(0,0,0,.12)}' +
    '.fpk-rt{margin-top:12px}' +
    '.fpk-rt b{display:block;font-size:16px;font-weight:600;line-height:1.4}' +
    '.fpk-rp{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin-top:auto;padding-top:10px;border-top:1px solid #efece8}' +
    '.fpk-rp em{font-style:normal;font-size:18px;font-weight:800;color:#141414;white-space:nowrap}.fpk-rp em.now{color:#e0322b}' +
    '.fpk-rp s{font-size:14px;font-weight:600;color:#8a8580;white-space:nowrap;text-decoration-color:#e0322b;text-decoration-thickness:2px}' +
    '.fpk-rp i{font-style:normal;font-size:12px;font-weight:700;color:#b42318;background:#fdecea;border-radius:999px;padding:3px 9px;white-space:nowrap;margin-inline-start:auto}' +
    '.fpk-off{position:absolute;top:12px;inset-inline-start:12px;background:#e0322b;color:#fff;font-size:13px;font-weight:800;padding:4px 11px;border-radius:999px;box-shadow:0 3px 10px rgba(224,50,43,.35)}' +
    '.fpk-rs{font-size:14px;color:#6b6b6b;margin-top:3px;line-height:1.45}.fpk-rs+.fpk-rs{margin-bottom:10px}' +
    '.fpk-ra{position:absolute;top:calc(50% - 10px);width:48px;height:48px;border-radius:50%;background:#fff;border:1px solid #e5e5e5;box-shadow:0 2px 8px rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;color:#141414}' +
    '.fpk-ra svg{width:22px;height:22px}' +
    '.fpk-ra.nx{left:-14px}.fpk-ra.pv{right:-14px}' +
    '.fpk-ra[disabled]{display:none}' +
    '@media (max-width:700px){.fpk-ra{display:none}}';
  (document.head || document.documentElement).appendChild(st);
  var sel = {};
  try { sel = JSON.parse(sessionStorage.getItem('fpk_sel') || '{}') || {}; } catch (e) {}
  var TZC = { 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM', 'Asia/Amman': 'JO', 'Asia/Beirut': 'LB', 'Europe/Istanbul': 'TR', 'Asia/Istanbul': 'TR' };
  function country(D) {
    var co = D.COUNTRIES, i;
    if (sel.country) for (i = 0; i < co.length; i++) if (co[i].name === sel.country || co[i].code === sel.country) return co[i];
    var code = 'AE';
    if (window.FpkGeo) code = window.FpkGeo.code();
    else try { code = TZC[Intl.DateTimeFormat().resolvedOptions().timeZone] || 'AE'; } catch (e) {}
    for (i = 0; i < co.length; i++) if (co[i].code === code) return co[i];
    return co[0];
  }
  function pnum(base, c) { return Math.max(c.step, Math.round(base * c.rate / c.step) * c.step); }
  function fmt(v, c) { return c.step < 1 ? (v % 1 ? v.toFixed(1) : String(v)) : Math.round(v).toLocaleString('en-US'); }
  function price(base, c) { return fmt(pnum(base, c), c); }
  function dur(m, s) {
    var h = Math.floor(m / 60), r = m % 60, t;
    if (!h) t = m + ' دقيقة';
    else t = (h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : h <= 10 ? h + ' ساعات' : h + ' ساعة') + (r ? ' و' + r + ' دقيقة' : '');
    return t + (s > 1 ? ' · ' + (s === 2 ? 'زيارتان' : s <= 10 ? s + ' زيارات' : s + ' زيارة') : '');
  }
  function pick(D, list) {
    var out = [], seen = {};
    list.forEach(function (x) {
      var cat = null;
      D.CATEGORIES.forEach(function (c) { if (c.id === x[0]) cat = c; });
      if (!cat || !cat.packages.length) return;
      var p = null, k = x[1];
      if (typeof k === 'number') p = cat.packages[Math.min(k, cat.packages.length - 1)];
      else if (k.indexOf('tier:') === 0) cat.packages.forEach(function (q) { if (!p && q.tier === k.slice(5)) p = q; });
      else cat.packages.forEach(function (q) { if (q.id === k) p = q; });
      if (!p) p = cat.packages[0];
      if (seen[p.id]) return; seen[p.id] = 1;
      out.push([cat, p]);
    });
    return out;
  }
  var ARW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var ARW2 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function section(id, title, badge, items, co) {
    var city = (sel.city && co.cities.some(function (c) { return c[0] === sel.city; })) ? sel.city : co.cities[0][0];
    var cards = items.map(function (it) {
      var c = it[0], p = it[1];
      var q = new URLSearchParams(); q.set('cat', c.id); q.set('country', co.code); q.set('city', city); q.set('pkg', p.id);
      if (sel.date) q.set('date', sel.date); if (sel.time) q.set('time', sel.time);
      return '<a class="fpk-rc" href="/ar/packages/?' + q.toString() + '">' +
        '<div class="fpk-ri"><img src="' + p.img + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async"><span class="fpk-rb">' + badge + '</span>' + (p.off ? '<span class="fpk-off">خصم <bdi dir="ltr">' + p.off + '%</bdi></span>' : '') + '</div>' +
        '<div class="fpk-rt"><b>' + esc(p.name) + '</b></div>' +
        '<div class="fpk-rs">' + esc(c.name) + ' · في ' + esc(city) + '</div>' +
        '<div class="fpk-rs">' + dur(p.minutes, p.sessions) + ' · ' + esc(p.tier) + '</div>' +
        '<div class="fpk-rp"><em' + (p.off ? ' class="now"' : '') + '>' + price(p.base, co) + ' ' + co.currency + '</em>' + (p.off ? '<s>' + price(p.was, co) + ' ' + co.currency + '</s><i>وفّر ' + fmt(Math.round((pnum(p.was, co) - pnum(p.base, co)) * 100) / 100, co) + ' ' + co.currency + '</i>' : '') + '</div></a>';
    }).join('');
    return '<section class="fpk-rsec" id="' + id + '"><h2>' + title + '</h2><button type="button" class="fpk-ra pv" aria-label="السابق">' + ARW2 + '</button><button type="button" class="fpk-ra nx" aria-label="التالي">' + ARW + '</button><div class="fpk-rrow">' + cards + '</div></section>';
  }
  function wrapOf(h) {
    var e = h;
    while (e.parentElement && e.parentElement !== document.body && e.parentElement.querySelectorAll('h2').length === 1) e = e.parentElement;
    return e;
  }
  function hideFresha() {
    var hs = document.querySelectorAll('h2');
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i];
      if (h.closest('#fpk-rec-wrap,#fpk-new-sec')) continue;
      if (RX.test((h.textContent || '').trim())) { var w = wrapOf(h); if (!w.classList.contains('fpk-hid')) w.classList.add('fpk-hid'); }
    }
  }
  function arrows(sec) {
    var row = sec.querySelector('.fpk-rrow'), pv = sec.querySelector('.pv'), nx = sec.querySelector('.nx');
    function upd() {
      var max = row.scrollWidth - row.clientWidth, x = Math.abs(row.scrollLeft);
      pv.disabled = x < 4; nx.disabled = x > max - 4;
    }
    function step() { return row.clientWidth * 0.9; }
    nx.onclick = function (e) { e.preventDefault(); row.scrollBy({ left: -step(), behavior: 'smooth' }); };
    pv.onclick = function (e) { e.preventDefault(); row.scrollBy({ left: step(), behavior: 'smooth' }); };
    row.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  }
  function ensure(D) {
    hideFresha();
    if (document.getElementById('fpk-rec-wrap')) return;
    var anchor = document.getElementById('fpk-rec-slot'), hs = anchor ? [] : document.querySelectorAll('h2');
    for (var i = 0; i < hs.length; i++) if (REVIEWS.test((hs[i].textContent || '').trim()) && !hs[i].closest('#fpk-rec-wrap')) { anchor = wrapOf(hs[i]); break; }
    if (!anchor) { var n = document.getElementById('fpk-new-sec'); if (!n) return; anchor = null; var hero = n; while (hero.parentElement && hero.parentElement.tagName !== 'MAIN' && hero.parentElement !== document.body) hero = hero.parentElement; if (!hero.parentElement) return; anchor = hero.nextSibling; if (!anchor) return; }
    var co = country(D);
    var wrap = document.createElement('div');
    wrap.id = 'fpk-rec-wrap';
    wrap.innerHTML = section('fpk-rec', 'توصياتنا', 'موصى به', pick(D, REC), co) + section('fpk-newpk', 'جديد لدينا', 'جديد', pick(D, NEW), co);
    var slot = document.getElementById('fpk-rec-slot');
    if (slot) slot.appendChild(wrap); else anchor.parentElement.insertBefore(wrap, anchor);
    wrap.querySelectorAll('.fpk-rsec').forEach(arrows);
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('#fpk-rec-wrap a.fpk-rc') : null;
    if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    location.assign(a.getAttribute('href'));
  }, true);
  function run() {
    var D = window.FreshaPackages; if (!D) return;
    ensure(D);
    var t = 0;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { ensure(D); }, 120); }).observe(document.body, { childList: true, subtree: true });
    setInterval(hideFresha, 1500);
  }
  function load() {
    if (window.FpkGeo && !load.geo) { load.geo = 1; return window.FpkGeo.ready(load, 1500); }
    if (window.FreshaPackages) return run();
    var s = document.createElement('script'); s.src = '/packages/data.js?v=15'; s.onload = run; document.head.appendChild(s);
  }
  // early hide pass (before hydration) and start after load
  if (document.body) hideFresha();
  if (document.readyState === 'complete') setTimeout(load, 600); else window.addEventListener('load', function () { setTimeout(load, 600); });
})();
