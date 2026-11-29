import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { Script } from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
async function files(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await files(file));
    else result.push(file);
  }
  return result;
}

test('build includes every public file with identical contents', async () => {
  for (const entry of ['index.html', '_redirects', 'ar', 'assets', 'fonts', 'packages', 'videos', 'entitymap.json', 'favicon.ico', 'manifest.webmanifest']) {
    const entryPath = path.join(root, entry);
    const list = ['ar', 'assets', 'fonts', 'packages', 'videos'].includes(entry) ? await files(entryPath) : [entryPath];
    for (const file of list) {
      const built = path.join(output, path.relative(root, file));
      assert.deepEqual(await readFile(built), await readFile(file), path.relative(root, file));
    }
  }
});

test('public build excludes backend, admin, environment and repository files', async () => {
  for (const file of await files(output)) {
    const relative = path.relative(output, file).replaceAll(path.sep, '/');
    assert.ok(!/^(server|client|shared|scripts|netlify|docs|\.git|node_modules)(\/|$)/.test(relative), relative);
    assert.ok(!/(^|\/)\.env(?:\.|$)/.test(relative), relative);
    assert.ok(!/^cloudflare-worker/.test(relative), relative);
  }
});

test('all migrated JavaScript files parse without execution', async () => {
  const paths = [...await files(path.join(root, 'packages')), ...await files(path.join(root, 'netlify'))]
    .filter(file => /\.m?js$/.test(file));
  for (const file of paths) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${path.relative(root, file)}: ${result.stderr}`);
  }
});

test('inline JavaScript parses without execution and page script files exist', async () => {
  for (const page of (await files(path.join(root, 'ar'))).filter(file => file.endsWith('.html'))) {
    const html = await readFile(page, 'utf8');
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
      const attrs = match[1];
      const src = /\bsrc=["']([^"']+)["']/i.exec(attrs)?.[1];
      if (src) {
        if (src.startsWith('/') && !src.startsWith('//')) await access(path.join(output, src.split(/[?#]/)[0]));
      } else if (match[2].trim() && !/\btype=["'](?:application\/ld\+json|application\/json|module)["']/i.test(attrs)) {
        new Script(match[2], { filename: page });
      }
    }
  }
});

test('booking form and original navigation are present', async () => {
  const html = await readFile(path.join(output, 'ar/packages/index.html'), 'utf8');
  for (const id of ['m-form', 'm-finish', 'm-step1', 'm-step2', 'm-pay']) {
    assert.ok(new RegExp(`id=["']${id}["']`).test(html), id);
  }
  const redirects = await readFile(path.join(output, '_redirects'), 'utf8');
  assert.match(redirects, /\/ar\/\s+302!/);
  assert.match(redirects, /\/ar\/search\s+\/ar\/packages\/index\.html\s+200/);
  assert.ok(!/^\/\*\s/m.test(redirects), 'no old SPA catch-all');
});
