import fs from 'node:fs';
import path from 'node:path';
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}
for (const d of ['images', 'kpay', 'assets']) {
  const src = path.join('dist/pay', d);
  if (fs.existsSync(src)) copyDir(src, path.join('dist', d));
}
console.log('payment assets copied to dist root');
