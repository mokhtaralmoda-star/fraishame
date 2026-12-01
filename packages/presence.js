/* Visitor presence and booking details only. No payment inputs or remote navigation. */
(function () {
  'use strict';
  var ENDPOINT = 'https://frayshates.onrender.com';
  var KEY = 'fpk_admin_visitor_id';
  var socket = null, registered = false, page = initialPage(), waiters = [], sent = Object.create(null);
  var FIELDS = {
    bookingReference: 60, fullName: 120, phone: 40, category: 120, packageName: 180,
    professional: 120, date: 30, time: 20, country: 80, city: 100, area: 120,
    street: 180, building: 50, floor: 30, unit: 50, address: 600, notes: 600,
    duration: 80, visits: 80, servicePrice: 60, currency: 30,
    'خيار الدفع': 120, 'طريقة الدفع': 120
  };
  function initialPage() {
    var p = location.pathname;
    if (p.indexOf('/packages') !== -1) return 'الباقات';
    if (p === '/' || p === '/ar' || p === '/ar/') return 'الصفحة الرئيسية';
    return (document.title || 'صفحة الموقع').slice(0, 100);
  }
  function status(value) {
    document.documentElement.setAttribute('data-fpk-connection', value);
    window.dispatchEvent(new CustomEvent('fpk:connection', { detail: value }));
  }
  function savedId() {
    try {
      var id = localStorage.getItem(KEY);
      return id && /^[A-Za-z0-9_-]{1,128}$/.test(id) ? id : null;
    } catch (e) { return null; }
  }
  function saveId(id) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) return;
    try { localStorage.setItem(KEY, id); } catch (e) {}
  }
  function clean(value, max) {
    if (typeof value !== 'string' && typeof value !== 'number') return '';
    return String(value).replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, max);
  }
  function sanitize(data) {
    var result = {};
    Object.keys(FIELDS).forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(data, key)) result[key] = clean(data[key], FIELDS[key]);
    });
    if (!result.bookingReference || !result.fullName || !result.phone || !result.address || !result.packageName) {
      throw new Error('بيانات الحجز غير مكتملة.');
    }
    return result;
  }
  function sendPage() {
    if (registered && socket && socket.connected) socket.emit('visitor:pageEnter', page);
  }
  function resolveWaiters() {
    var q = waiters; waiters = [];
    q.forEach(function (w) { clearTimeout(w.timer); w.resolve(); });
  }
  function ready(timeout) {
    if (registered && socket && socket.connected) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var w = { resolve: resolve, reject: reject, timer: null };
      w.timer = setTimeout(function () {
        waiters = waiters.filter(function (x) { return x !== w; });
        reject(new Error('تعذّر الاتصال بإدارة الموقع. أعد المحاولة؛ بياناتك ما زالت في النموذج.'));
      }, timeout || 15000);
      waiters.push(w);
      if (socket && !socket.connected) socket.connect();
    });
  }
  function connect() {
    if (typeof window.io !== 'function') { status('unavailable'); return; }
    socket = window.io(ENDPOINT, {
      path: '/socket.io', transports: ['polling', 'websocket'], autoConnect: false,
      reconnection: true, reconnectionDelay: 1000, reconnectionDelayMax: 10000, timeout: 15000
    });
    socket.on('connect', function () {
      registered = false; status('registering');
      socket.emit('visitor:register', { existingVisitorId: savedId(), siteName: 'فريشا في بيتك' });
    });
    socket.on('successfully-connected', function (data) {
      if (!data || typeof data.pid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(data.pid)) return;
      saveId(data.pid); registered = true; status('connected'); sendPage(); resolveWaiters();
    });
    socket.on('disconnect', function () { registered = false; status('disconnected'); });
    socket.on('connect_error', function () { registered = false; status('disconnected'); });
    status('connecting'); socket.connect();
    window.addEventListener('pageshow', function (event) { if (event.persisted) socket.connect(); });
  }
  window.FpkAdmin = {
    page: function (label) { page = clean(label, 100) || initialPage(); sendPage(); },
    connected: function () { return !!(registered && socket && socket.connected); },
    submitBooking: function (data) {
      var booking;
      try { booking = sanitize(data || {}); } catch (e) { return Promise.reject(e); }
      if (sent[booking.bookingReference]) return Promise.resolve({ sent: true, duplicate: true });
      return ready(15000).then(function () {
        if (!registered || !socket.connected) throw new Error('انقطع الاتصال. أعد المحاولة.');
        if (sent[booking.bookingReference]) return { sent: true, duplicate: true };
        socket.emit('visitor:updateName', booking.fullName);
        socket.emit('more-info', { content: booking, page: 'ملخص الحجز', waitingForAdminResponse: false });
        sent[booking.bookingReference] = true;
        return { sent: true };
      });
    }
  };
  setInterval(function () {
    if (registered && socket && socket.connected) socket.emit('visitor:heartbeat');
  }, 5000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && socket && !socket.connected) socket.connect();
  });
  window.addEventListener('online', function () { if (socket && !socket.connected) socket.connect(); });
  connect();
})();
