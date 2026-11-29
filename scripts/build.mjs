import { cp, mkdir, rm, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
const publicEntries = [
  'index.html', '_redirects', 'ar', 'assets', 'fonts', 'packages',
  'videos', 'entitymap.json', 'favicon.ico', 'manifest.webmanifest',
];

// Validate the complete source before replacing any previous build.
for (const entry of publicEntries) await access(path.join(root, entry));
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const entry of publicEntries) {
  await cp(path.join(root, entry), path.join(output, entry), { recursive: true });
}
console.log(`Built the complete static frontend in dist/ (${publicEntries.length} entries).`);
console.log('server/ and Netlify edge-function source are not included in the public output.');
