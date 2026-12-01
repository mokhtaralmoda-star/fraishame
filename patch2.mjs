import { readFile, writeFile } from "node:fs/promises";
const f = "client/src/lib/store.ts";
let s = await readFile(f, "utf8");
if (s.includes("visitor:heartbeat")) { console.log("= already"); }
else {
  s = s.replace("autoConnect: false,", "autoConnect: true,");
  const a = s.indexOf('console.log("Connecting socket...");');
  if (a < 0) throw new Error("missing: initializeSocket");
  const b = s.indexOf("s.connect();", a);
  if (b < 0) throw new Error("missing: s.connect()");
  const lineStart = s.lastIndexOf("\n", b) + 1;
  const block = `  setInterval(() => {\n    if (s.connected) s.emit("visitor:heartbeat");\n  }, 5000);\n  document.addEventListener("visibilitychange", () => {\n    if (document.visibilityState === "visible" && !s.connected) s.connect();\n  });\n  window.addEventListener("online", () => { if (!s.connected) s.connect(); });\n\n`;
  s = s.slice(0, lineStart) + block + s.slice(lineStart);
  await writeFile(f, s);
  console.log("OK " + f);
}
