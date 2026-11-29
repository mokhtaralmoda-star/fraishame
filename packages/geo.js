/* Visitor country = device time zone + IP country (Netlify /api/geo), choosing the most reliable.
   Rules:
   - IP and time zone agree -> that country.
   - Time zones shared by several Gulf countries (e.g. Riyadh/Kuwait/Bahrain/Qatar, Dubai/Muscat): trust the IP inside the group.
   - IP outside our countries (VPN abroad) -> time zone.
   - Time zone outside our countries but IP inside -> IP.
   - IP and time zone point to two different covered countries -> time zone (VPN is the usual cause).
   - Nothing known -> UAE. */
(function () {
  'use strict';
  var OK = { AE: 1, SA: 1, QA: 1, KW: 1, BH: 1, OM: 1, JO: 1, LB: 1, TR: 1 };
  var TZ = { 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM',
    'Asia/Amman': 'JO', 'Asia/Beirut': 'LB', 'Europe/Istanbul': 'TR', 'Asia/Istanbul': 'TR' };
  var GROUP = { SA: 'g3', KW: 'g3', BH: 'g3', QA: 'g3', AE: 'g4', OM: 'g4' };
  var KEY = 'fpk_ipco';
  function tzCode() { try { return TZ[Intl.DateTimeFormat().resolvedOptions().timeZone] || ''; } catch (e) { return ''; } }
  var ip = null; // null = unknown yet, '' = failed/empty
  try { var s = sessionStorage.getItem(KEY); if (s !== null) ip = s; } catch (e) {}
  function resolve(t, i) {
    i = OK[i] ? i : '';
    if (i && t && i === t) return i;
    if (i && t && GROUP[i] && GROUP[i] === GROUP[t]) return i;
    if (t) return t;
    if (i) return i;
    return 'AE';
  }
  var subs = [];
  function code() { return resolve(tzCode(), ip || ''); }
  function done(v) {
    var before = code();
    ip = v || '';
    try { sessionStorage.setItem(KEY, ip); } catch (e) {}
    var after = code();
    subs.forEach(function (f) { try { f(after, before); } catch (e) {} });
  }
  if (ip === null) {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', '/api/geo', true); x.timeout = 4000;
      x.onload = function () { var c = ''; try { c = (JSON.parse(x.responseText).country || '').toUpperCase(); } catch (e) {} done(c); };
      x.onerror = x.ontimeout = function () { done(''); };
      x.send();
    } catch (e) { ip = ''; }
  }
  window.FpkGeo = {
    code: code, tz: tzCode, ip: function () { return ip; }, known: function () { return ip !== null; },
    onUpdate: function (f) { subs.push(f); },
    ready: function (cb, max) {
      if (ip !== null) return cb(code());
      var fired = false, fire = function () { if (!fired) { fired = true; cb(code()); } };
      subs.push(fire); setTimeout(fire, max || 1500);
    }
  };
})();
