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

function bookingFinishHarness(source, plan, method) {
  const start = source.indexOf("  $('#m-finish').addEventListener('click', function () {");
  const end = source.indexOf("  $('#m-form').addEventListener('input'", start);
  assert.ok(start !== -1 && end > start, 'final booking handler exists');
  const nodes = new Map();
  const handlers = {};
  const sent = [];
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, {
      hidden: false, textContent: '', reset() {},
      addEventListener(event, handler) { handlers[selector + ':' + event] = handler; },
    });
    return nodes.get(selector);
  };
  const context = {
    $: node, cur: {
      name: 'Test Customer', phone: '+962 790000000', addr: 'Test address',
      cat: { name: 'البستنة والحدائق' }, p: { name: 'باقة شاملة', minutes: 240, sessions: 1, base: 153.5 },
      details: { area: 'Test area', street: 'Test street', building: '12', floor: '4', unit: '43', notes: 'Test note' },
      pro: null, sending: false, plan: plan?.id || null, planObj: plan,
      pay: method?.id || null, payLabel: method?.label || '',
    },
    state: { date: '2026-12-01', time: '18:00', city: 'عمان', country: { name: 'الأردن', currency: 'د.أ' } },
    window: { FpkAdmin: { submitBooking(data) { sent.push(data); return Promise.resolve(); }, page() {} } },
    modal: { querySelector() { return { classList: { remove() {} }, scrollTop: 0 }; } },
    pn: p => p.name, dur: n => String(n), visits: n => String(n), price: n => String(n),
    updFoot() {}, fillSum() {},
  };
  new Script(source.slice(start, end)).runInNewContext(context);
  return { context, sent, finish() { handlers['#m-finish:click'].call(node('#m-finish')); } };
}

test('booking payload uses the selected payment plan and method with Arabic field names', async () => {
  const source = await readFile(path.join(root, 'packages/app.js'), 'utf8');
  for (const [plan, method] of [
    [{ id: 'dep', t: 'دفع 5% من المبلغ' }, { id: 'card', label: 'بطاقة بنكية' }],
    [{ id: 'full', t: 'دفع كامل المبلغ' }, { id: 'knet', label: 'كي نت' }],
  ]) {
    const harness = bookingFinishHarness(source, plan, method);
    harness.finish();
    assert.equal(harness.sent.length, 1);
    assert.equal(harness.sent[0]['خيار الدفع'], plan.t);
    assert.equal(harness.sent[0]['طريقة الدفع'], method.label);
    assert.equal(harness.sent[0].phone, '+962 790000000');
    assert.equal(harness.sent[0].unit, '43');
    await Promise.resolve();
  }
});

test('payment selections remain required and repeated clicks do not submit twice', async () => {
  const source = await readFile(path.join(root, 'packages/app.js'), 'utf8');
  for (const [plan, method] of [[null, { id: 'card', label: 'بطاقة بنكية' }], [{ id: 'dep', t: 'دفع 5%' }, null]]) {
    const harness = bookingFinishHarness(source, plan, method);
    harness.finish();
    assert.equal(harness.sent.length, 0);
  }
  const harness = bookingFinishHarness(source, { id: 'full', t: 'دفع كامل المبلغ' }, { id: 'card', label: 'بطاقة بنكية' });
  harness.finish(); harness.finish();
  assert.equal(harness.sent.length, 1);
  await Promise.resolve();
});

test('booking allowlist preserves both selected payment labels in the existing admin event', async () => {
  const source = await readFile(path.join(root, 'packages/presence.js'), 'utf8');
  const events = [], handlers = {};
  const socket = {
    connected: false,
    on(name, callback) { handlers[name] = callback; },
    emit(name, data) { events.push({ name, data }); },
    connect() {
      this.connected = true;
      handlers.connect();
      handlers['successfully-connected']({ pid: 'local-test-visitor' });
    },
    disconnect() { this.connected = false; },
  };
  const context = {
    window: { io: () => socket, dispatchEvent() {}, addEventListener() {} },
    document: { title: 'Local test', documentElement: { setAttribute() {} } },
    location: { pathname: '/ar/packages/' },
    localStorage: { getItem() { return null; }, setItem() {} },
    CustomEvent: class { constructor(name, options) { this.type = name; this.detail = options.detail; } },
    setTimeout, clearTimeout,
  };
  new Script(source).runInNewContext(context);
  await context.window.FpkAdmin.submitBooking({
    bookingReference: 'LOCAL-PAYMENT-TEST', fullName: 'Local test', phone: '+962 790000000',
    address: 'Local test address', packageName: 'Local package',
    'خيار الدفع': 'دفع كامل المبلغ', 'طريقة الدفع': 'كي نت',
    unrelatedField: 'not part of booking',
  });
  const submissions = events.filter(event => event.name === 'more-info');
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].data.content['خيار الدفع'], 'دفع كامل المبلغ');
  assert.equal(submissions[0].data.content['طريقة الدفع'], 'كي نت');
  assert.equal(submissions[0].data.content.unrelatedField, undefined);
  assert.equal(submissions[0].data.page, 'ملخص الحجز');
});
