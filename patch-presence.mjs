import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
const G = 20000;
const need = (c, w) => { if (!c) throw new Error("missing: " + w); };
const R = async (f, fn) => {
  const a = await readFile(f, "utf8");
  const b = fn(a);
  if (a === b) { console.log("= " + f); return; }
  await writeFile(f, b);
  console.log("OK " + f);
};
await R("server/index.js", s => {
  if (s.includes("PRESENCE_GRACE_MS")) return s;
  need(s.includes("// Cleanup stale connections"), "sweeper");
  s = s.replace("// Cleanup stale connections", `var PRESENCE_GRACE_MS = ${G};
var offlineTimers = new Map();

function clearOfflineTimer(id) {
  var t = offlineTimers.get(id);
  if (t) { clearTimeout(t); offlineTimers.delete(id); }
}

function markOffline(id, sid) {
  if (Array.from(visitors.values()).some(function (v) { return v._id === id && v.isConnected; })) return;
  var sv = savedVisitors.find(function (v) { return v._id === id; });
  if (sv) { sv.isConnected = false; saveData(); }
  admins.forEach(function (a, k) {
    io.to(k).emit("visitor:disconnected", { visitorId: id, socketId: sid });
  });
}

function scheduleOfflineCheck(id, sid) {
  clearOfflineTimer(id);
  offlineTimers.set(id, setTimeout(function () {
    offlineTimers.delete(id);
    markOffline(id, sid);
  }, PRESENCE_GRACE_MS));
}

// Cleanup stale connections`);
  const reg = 'socket.on("visitor:register"';
  need(s.includes(reg), "register");
  s = s.replace(reg, `socket.on("visitor:heartbeat", function () {
    var v = visitors.get(socket.id);
    if (!v) return;
    v.lastSeen = Date.now();
    v.isConnected = true;
    var sv = savedVisitors.find(function (x) { return x._id === v._id; });
    if (sv) { sv.lastSeen = v.lastSeen; sv.isConnected = true; }
    clearOfflineTimer(v._id);
  });

  ${reg}`);
  const n = "visitors.set(socket.id, visitor);";
  const p = s.indexOf(n, s.indexOf(reg));
  need(p > 0, "visitors.set");
  s = s.slice(0, p) + n + "\n    clearOfflineTimer(visitor._id);\n    visitor.lastSeen = Date.now();" + s.slice(p + n.length);
  const d = /\/\/ Delay disconnect notification[^\n]*\n[\s\S]*?\}, 1000\);[^\n]*/;
  need(d.test(s), "disconnect");
  s = s.replace(d, "scheduleOfflineCheck(visitorId, socketId);");
  const w = /\/\/ Check if visitor reconnected with a different socket[\s\S]*?if \(!reconnected\) \{/;
  need(w.test(s), "sweeper decision");
  s = s.replace(w, `const sv2 = savedVisitors.find(v => v._id === visitorId);
        const seen = (sv2 && sv2.lastSeen) || visitor.lastSeen || 0;
        if (Date.now() - seen > PRESENCE_GRACE_MS) {`);
  const c = s.indexOf("cleaned++;");
  need(c > 0, "cleaned++");
  s = s.slice(0, c) + "else scheduleOfflineCheck(visitorId, socketId);\n      " + s.slice(c);
  return s.replace(/pingInterval:\s*\d+/, "pingInterval: 10000").replace(/pingTimeout:\s*\d+/, "pingTimeout: 25000");
});
await R("packages/presence.js", s => {
  if (s.includes("visitor:heartbeat")) return s;
  const ph = /[ \t]*window\.addEventListener\('pagehide'[^\n]*\n/;
  need(ph.test(s), "pagehide");
  s = s.replace(ph, "");
  need(s.includes("\n  connect();"), "connect");
  return s.replace("\n  connect();", `
  setInterval(function () {
    if (registered && socket && socket.connected) socket.emit('visitor:heartbeat');
  }, 5000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && socket && !socket.connected) socket.connect();
  });
  window.addEventListener('online', function () { if (socket && !socket.connected) socket.connect(); });
  connect();`);
});
await R("client/src/lib/store.ts", s => {
  if (s.includes("visitor:heartbeat")) return s;
  need(s.includes("autoConnect: false,"), "autoConnect");
  s = s.replace("autoConnect: false,", "autoConnect: true,");
  const a = `  console.log("Connecting socket...");
  s.connect();`;
  need(s.includes(a), "initializeSocket");
  return s.replace(a, `  setInterval(() => {
    if (s.connected) s.emit("visitor:heartbeat");
  }, 5000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !s.connected) s.connect();
  });
  window.addEventListener("online", () => { if (!s.connected) s.connect(); });

${a}`);
});
for (const f of ["pay/index.html", "client/pay/index.html", "dist/pay/index.html", "client/index.html", "index.html"]) {
  if (existsSync(f)) await R(f, s => s.replace(/[ \t]*<script[^>]*presence\.js[^>]*>\s*<\/script>\s*\n?/gi, ""));
}
console.log("DONE");
