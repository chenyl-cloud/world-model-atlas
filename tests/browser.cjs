'use strict';
// Run with Playwright and Chromium. No network resources or model downloads are required.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { preview } = require('../tools/preview.cjs');
const { pages, terms, storageKey } = require('../atlas-data.js');

const widths = [320, 390, 768, 1024, 1280, 1440, 1700];
const viewport = { width: 1280, height: 840 };

async function layouts(page, base) {
  const docs = ['index.html', ...pages.map(item => item.href)];
  const known = new Set(docs);
  for (const file of docs) {
    await page.goto(base + file);
    const report = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(n => n.id);
      return {
        duplicates: ids.filter((id, i) => ids.indexOf(id) !== i),
        brokenImages: [...document.images].filter(img => !img.complete || !img.naturalWidth).length,
        links: [...document.links].filter(a => a.origin === location.origin).map(a => a.pathname.slice(1)),
        missing: [...document.links].filter(a => a.pathname === location.pathname && a.hash &&
          !document.getElementById(a.hash.slice(1))).map(a => a.hash)
      };
    });
    assert.deepEqual(report.duplicates, [], file);
    assert.deepEqual(report.missing, [], file);
    assert.equal(report.brokenImages, 0, file);
    report.links.forEach(dest => assert.ok(known.has(dest), file + ' → ' + dest));
    for (const width of widths) {
      await page.setViewportSize({ ...viewport, width });
      const excess = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => {
        resolve(document.documentElement.scrollWidth - innerWidth);
      }))));
      assert.ok(excess <= 1, `${file} at ${width}px overflows by ${excess}px`);
    }
  }
  await page.setViewportSize(viewport);
  console.log('PASS', docs.length * widths.length, 'layouts, local links, images, unique IDs');
}

async function checkSearch(page, base) {
  await page.goto(base);
  await page.locator('.scene-heading label').click();
  assert.equal(await page.locator('.predicted').first().evaluate(el => getComputedStyle(el).opacity), '0');
  await page.locator('.scene-heading label').click();
  assert.equal(await page.locator('.predicted').first().evaluate(el => getComputedStyle(el).opacity), '1');
  const input = page.locator('#searchInput');
  const active = page.locator('.search-result[aria-selected="true"]');
  for (const [query, wanted] of [
    ['I-JEPA', 'i-jepa-flow.html'], ['V-JEPA', 'v-jepa-flow.html'],
    ['V-JEPA 2', 'v-jepa2-flow.html'], ['vjepa2', 'v-jepa2-flow.html'],
    ['Dreamer 4', 'dreamer4-flow.html'], ['DreamerV3', 'dreamerv3-flow.html'],
    ['JEPA', 'jepa-route.html'], ['开悟', 'kairos-route.html'], ['BWM', 'boundless-flow.html']
  ]) {
    await page.keyboard.press('Control+k');
    assert.equal(await input.inputValue(), '');
    await input.fill(query);
    assert.equal(await active.getAttribute('href'), wanted, query);
    await input.press('Enter');
    await page.waitForURL(base + wanted);
    await page.goBack();
  }
  await page.click('#searchTrigger');
  await input.fill('JEPA');
  assert.equal(await page.locator('.search-result').count(), 4);
  await input.press('ArrowDown');
  assert.equal(await active.getAttribute('href'), 'i-jepa-flow.html');
  await input.press('ArrowUp');
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  assert.ok(await page.isVisible('#searchDialog'));
  await input.fill('does not exist');
  assert.equal(await active.count(), 0);
  await input.press('Escape');
  assert.ok(!await page.isVisible('#searchDialog'));
  for (const term of terms) {
    await page.keyboard.press('Control+k');
    await input.fill(term.title.split(' · ')[0]);
    await input.press('Enter');
    await page.waitForURL(base + term.href);
    assert.ok(await page.locator(term.href).evaluate(el => el === document.activeElement));
  }
  console.log('PASS model searches, keyboard, IME, term anchors and prediction overlay');
}

async function diagrams(page, base) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const item of pages) {
    await page.goto(base + item.href);
    const counter = page.locator('#counter,#stepCounter');
    const initial = await counter.innerText();
    await page.locator('#next,#nextStep').click();
    assert.notEqual(await counter.innerText(), initial, item.id);
    await page.locator('#prev,#prevStep').click();
    assert.equal(await counter.innerText(), initial, item.id);
    const play = page.locator('#playPause,#play');
    await play.click();
    assert.match(await play.innerText(), /暂停/, item.id);
    await play.click();
    assert.match(await play.innerText(), /播放/, item.id);
    for (const tab of await page.locator('button[role="tab"], button[data-view], button[data-goal]').all()) {
      if (!await tab.isVisible()) continue;
      await tab.click();
      const state = await tab.evaluate(el => el.getAttribute('aria-selected') || el.getAttribute('aria-pressed'));
      assert.equal(state, 'true', item.id + ' ' + await tab.innerText());
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(base + 'model-comparison.html');
  await page.click('#playPause');
  const [step, total] = (await page.innerText('#stepCounter')).split('/').map(Number);
  assert.equal(step, total);
  console.log('PASS 11 diagrams, playback controls, tabs, comparison goals and reduced motion');
}

async function progress(page, base) {
  await page.goto(base);
  const peer = await page.context().newPage();
  await peer.goto(base + 'index.html');
  const key = storageKey;
  const waitCount = (target, count) => target.waitForFunction(n =>
    document.querySelector('#overallCount')?.textContent === '已学 ' + n + ' / 11', count);
  await page.evaluate(k => localStorage.setItem(k, '["i-jepa","i-jepa","constructor","removed"]'), key);
  await page.reload();
  await waitCount(page, 1);
  await waitCount(peer, 1);
  await page.click('[data-progress-toggle="i-jepa"]');
  await waitCount(peer, 0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + pages[0].href);
  for (const [index, item] of pages.entries()) {
    await page.waitForURL(base + item.href);
    await page.click('.atlas-jump');
    const panel = page.locator('.atlas-lesson');
    assert.equal(await panel.getAttribute('data-atlas-lesson'), item.id);
    await panel.locator('summary').click();
    assert.equal(await panel.locator('.lesson-refs a').count(), item.refs.length);
    const mark = panel.locator('[data-progress-toggle]');
    assert.equal(await mark.getAttribute('aria-pressed'), 'false');
    await mark.click();
    await waitCount(peer, index + 1);
    if (!index) {
      await page.reload();
      assert.equal(await mark.getAttribute('aria-pressed'), 'true');
      assert.equal(await peer.getAttribute('#resumeLearning', 'href'), pages[1].href);
    }
    await panel.locator('.lesson-next').click();
  }
  await page.waitForURL(base + 'index.html#progress');
  await waitCount(page, 11);
  assert.equal(await page.innerText('#overallPercent'), '100%');
  assert.deepEqual(await page.locator('[data-route-count]').allTextContents(), ['4 / 4', '3 / 3', '2 / 2', '1 / 1']);
  await page.click('#resetProgress');
  await waitCount(peer, 0);
  await page.click('#undoProgress');
  await waitCount(peer, 11);
  await page.click('#resetProgress');
  await page.reload();
  await waitCount(page, 0);
  await peer.close();

  // In private contexts access can throw on read or only on write.
  for (const method of ['getItem', 'setItem']) {
    const blocked = await page.context().newPage();
    await blocked.addInitScript(name => {
      Storage.prototype[name] = () => { throw new DOMException('Storage unavailable'); };
    }, method);
    await blocked.goto(base + 'i-jepa-flow.html');
    await blocked.click('[data-progress-toggle]');
    assert.match(await blocked.innerText('[data-storage-note]'), /无法保存/);
    assert.match(await blocked.innerText('[data-lesson-count]'), /1 \/ 11/);
    await blocked.close();
  }
  console.log('PASS mobile reading path, old progress, sync, reset, undo, blocked storage');
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.ATLAS_BROWSER || undefined });
  const server = preview();
  const errors = [];
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:' + server.address().port + '/';
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    context.setDefaultTimeout(6500);
    context.on('page', page => {
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
    });
    await context.route('**/*', route => {
      if (route.request().url().startsWith(base)) return route.continue();
      errors.push(route.request().url());
      return route.abort();
    });
    const page = await context.newPage();
    await layouts(page, base);
    await checkSearch(page, base);
    await diagrams(page, base);
    await progress(page, base);
    await context.close();
    assert.deepEqual(errors, []);
    console.log('PASS no script errors or off-site requests');
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
