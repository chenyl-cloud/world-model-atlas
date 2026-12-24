'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pages, terms, sources, storageKey, search, parseProgress } = require('../atlas-data.js');
const { preview, files } = require('../tools/preview.cjs');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('specific model names reach the right page before a route overview', () => {
  const cases = {
    'i-jepa': ['I-JEPA', 'ijepa', 'I JEPA', 'Ｉ－ＪＥＰＡ'],
    'v-jepa': ['V-JEPA', 'vjepa', 'v_jepa', 'V‑JEPA'],
    'v-jepa2': ['V-JEPA 2', 'vjepa2', 'v jepa-2', ' V-JEPA 2-AC '],
    dreamerv3: ['DreamerV3', 'dreamer v3', 'Dreamer 3'],
    dreamer4: ['Dreamer 4', 'DreamerV4', 'dreamer4'],
    'jepa-route': ['JEPA', 'jepa路线'],
    'dreamer-route': ['Dreamer', 'PlaNet', 'DreamerV2'],
    'kairos-route': ['Kairos', '开悟', '开悟 3.0', 'Kairos3.1'],
    'kairos-flow': ['Kairos v3', '开悟 v3', 'Kairos WAM'],
    boundless: ['Boundless', 'BWM', 'boundless world model'],
    comparison: ['比较', '四路线', '四条路线', '对比']
  };
  for (const [id, queries] of Object.entries(cases)) {
    for (const query of queries) assert.equal(search(query)[0]?.id, id, query);
  }
  assert.equal(search('not-in-this-catalog').length, 0);
  assert.equal(search('   ').length, 11);
});

test('no duplicate destinations, and all 11 terms retain their anchors', () => {
  for (const item of [...pages, ...terms]) {
    for (const query of [item.title, ...(item.aliases || item.title.split(/[·/]/))]) {
      const hits = search(query);
      assert.equal(hits[0]?.href, item.href, query);
      assert.equal(new Set(hits.map(hit => hit.href)).size, hits.length);
    }
  }
  assert.equal(search('MPC')[0].href, '#term-planner');
  assert.equal(search('latent')[0].href, '#term-latent');
  assert.equal(search('闭环')[0].href, '#term-closed-loop');
  assert.equal(search('动作条件')[0].href, '#term-action-conditioning');
  assert.ok(search('视频 规划').some(hit => hit.id === 'v-jepa2'));
});

test('v0.1.0 progress is retained, malformed or foreign entries are ignored', () => {
  assert.equal(storageKey, 'world-model-atlas.progress.v1');
  const ids = ['jepa-route', 'i-jepa', 'v-jepa', 'v-jepa2', 'dreamer-route', 'dreamerv3',
    'dreamer4', 'kairos-route', 'kairos-flow', 'boundless', 'comparison'];
  assert.deepEqual(pages.map(page => page.id), ids);
  assert.deepEqual([...parseProgress(JSON.stringify(ids))], ids);
  for (const raw of [null, '{', '"x"', '{}', '123', 'null']) assert.equal(parseProgress(raw).size, 0);
  const dirty = ['i-jepa', 'i-jepa', '__proto__', 'valueOf', 'removed', false, 'comparison'];
  assert.deepEqual([...parseProgress(JSON.stringify(dirty))], ['i-jepa', 'comparison']);
});

test('catalog, static links and reading controls stay in sync', () => {
  const home = read('index.html');
  const ids = pattern => [...home.matchAll(pattern)].map(match => match[1]);
  assert.equal(pages.length, 11);
  assert.equal(terms.length, 11);
  assert.deepEqual(ids(/data-progress-toggle="([^"]+)"/g), pages.map(page => page.id));
  assert.deepEqual(ids(/data-page-id="([^"]+)"/g), pages.map(page => page.id));
  for (const term of terms) assert.ok(home.includes(`id="${term.href.slice(1)}"`));
  for (const page of pages) {
    const html = read(page.href);
    assert.ok(home.includes(`href="${page.href}"`));
    assert.ok(html.includes(`data-atlas-lesson="${page.id}"`));
    assert.ok(page.question && page.claim && page.takeaway && page.refs.length);
    for (const key of page.refs) assert.match(sources[key].url, /^https:\/\//);
  }
  for (const ref of Object.values(sources)) {
    if (ref.url.startsWith('https://github.com/')) assert.match(ref.url, /\/tree\/[a-f0-9]{40}$/);
  }
  for (const file of files) {
    assert.ok(fs.statSync(path.join(root, file)).isFile());
    if (!file.endsWith('.html')) continue;
    const html = read(file);
    assert.ok(html.indexOf('atlas-data.js') >= 0 && html.indexOf('atlas-data.js') < html.indexOf('reading.js'));
    for (const [, link] of html.matchAll(/<(?:a|link|img|script)\b[^>]*?\s(?:href|src)="([^"]+)"/g)) {
      if (link.startsWith('https://') || link.includes('${')) continue;
      const [dest, anchor] = link.split('#');
      assert.ok(files.has(dest || file), `${file} → ${link}`);
      if (anchor) assert.ok(read(dest || file).includes(`id="${anchor}"`), `${file} → ${link}`);
    }
  }
});

test('loopback preview serves only site files', async t => {
  const server = preview();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  for (const file of files) {
    const response = await fetch(base + file + '?preview=1');
    assert.equal(response.status, 200);
    assert.equal(await response.text(), read(file));
  }
  assert.equal((await fetch(base, { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  for (const file of ['.git/config', '.env', 'README.md', 'tests/atlas.test.cjs', 'tools/preview.cjs']) {
    assert.equal((await fetch(base + file)).status, 404);
  }
});
