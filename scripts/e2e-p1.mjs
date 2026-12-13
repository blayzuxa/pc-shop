import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { telegramMessage as message } from './e2e-order-builder.mjs';
import { chromium } from 'playwright';

const base = process.env.SCOUTPC_TEST_BASE ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch({ executablePath: process.env.SCOUTPC_CHROMIUM });
const idPattern = /SP-[0-9A-F]{20}/;
const errors = [];
async function newPage(width = 390, height = 844) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(7000);
  await page.context().route('**/*', route =>
    new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.events = [];
    window.ym = (...event) => window.events.push(event);
    window.open = url => { window.target = url; return null; };
  });
  return page;
}

async function checkMobile() {
  for (const [width, height] of [[320, 568], [360, 740], [390, 844]]) {
    const page = await newPage(width, height);
    let tracker = 0;
    page.on('request', req => { if (req.url().includes('mc.yandex.ru')) tracker++; });
    for (const [path, selector] of [
      ['/', '.hero-text .hero-buttons a:first-child'],
      ['/igrovye-kompyutery-krasnodar.html', '.hero-text .hero-buttons a:first-child'],
      ['/catalog.html', '.catalog-filters label:nth-of-type(2)'],
      ['/scout-start.html', '.product-actions .product-primary'],
    ]) {
      await page.goto(base + path);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(document.getAnimations().filter(a => a instanceof CSSTransition)
          .map(a => a.finished.catch(() => {})));
      });
      const panel = await page.locator('#privacyConsent').boundingBox();
      const action = await page.locator(selector).boundingBox();
      assert.ok(action.y + action.height <= panel.y, JSON.stringify({ width, path, action, panel }));
      for (const id of ['#privacyDecline', '#privacyAccept']) {
        const button = await page.locator(id).boundingBox();
        assert.ok(button.height >= 44 && button.y + button.height <= height);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    await page.click('#privacyDecline');
    assert.equal(tracker, 0);
    await page.click('#privacyReopen');
    await page.click('#privacyAccept');
    await page.waitForFunction(() => window.events.some(e => e[1] === 'init'));
    await page.click('#privacyReopen');
    await page.click('#privacyDecline');
    await page.evaluate(() => window.scoutpcGoal('contact_phone'));
    assert.equal(await page.evaluate(() => window.events.some(e => e[1] === 'reachGoal')), false);
    await page.close();
    console.log('PASS mobile consent, revoke and first actions', width);
  }
}

async function checkModels() {
  const page = await newPage();
  await page.goto(base + '/');
  await page.click('#privacyDecline');
  const home = await page.locator('.pc-card').evaluateAll(cards => cards.map(card => ({
    quote: card.querySelector('[data-quote]').href,
    path: card.querySelector('.pc-model-link').getAttribute('href'),
    title: card.querySelector('h3 a').getAttribute('href'),
    price: card.querySelector('.pc-price').textContent.trim(),
  })));
  assert.equal(new Set(home.map(x => x.path)).size, 8);
  assert.equal(new Set(home.map(x => message(x.quote).match(idPattern)?.[0])).size, 8);
  const max = page.locator('#amd-group [data-model-max]').first();
  await max.evaluate(a => a.click());
  assert.equal(await page.locator('#maxQuote textarea').inputValue(),
    message(await page.locator('#amd-group [data-quote]').first().getAttribute('href')));
  await page.keyboard.press('Escape');
  await page.goto(base + '/catalog.html');
  const catalog = await page.locator('.full-catalog-card').evaluateAll(cards => cards.map(card => ({
    path: card.querySelector('h2 a').getAttribute('href'),
    price: card.querySelector('.catalog-price').textContent.trim(),
    quote: card.querySelector('[data-quote]').href,
    parts: [...card.querySelectorAll('.catalog-parts dd')].map(e => e.textContent),
  })));
  assert.equal(catalog.length, 8);
  for (const item of catalog) {
    const card = home.find(x => x.path === item.path);
    assert.equal(card.title, item.path);
    assert.equal(card.price, item.price);
    await page.goto(base + item.path);
    const platform = item.path.endsWith('intel') ? 'Intel' : 'AMD';
    assert.equal(await page.locator('.product-price').textContent(), platform + ' · ' + item.price);
    const specs = await page.locator('.h1-specs').textContent();
    assert.ok(specs.includes(item.parts[0].replace(/^(AMD|Intel) /, '')));
    const hero = await page.locator('.product-primary').getAttribute('href');
    assert.equal(hero, await page.locator('.product-cta [data-quote]').getAttribute('href'));
    assert.equal(hero, await page.locator(item.path.slice(item.path.indexOf('#')) + ' [data-quote]').getAttribute('href'));
    for (const href of [hero, card.quote, item.quote]) {
      const draft = message(href);
      assert.match(draft, idPattern);
      for (const value of [...item.parts, item.price, item.path, platform]) assert.ok(draft.includes(value), value);
    }
    await page.evaluate(() => { location.hash = 'variants'; });
    assert.equal(hero, await page.locator('.product-primary').getAttribute('href'));
    const customize = await page.locator('[data-customize]').getAttribute('href');
    await page.goto(new URL(customize, base).href);
    assert.equal(await page.locator('[data-group=platform] [aria-pressed=true]').textContent(), platform);
    assert.equal(await page.inputValue('#builderBudgetAmount'), item.price.replace(/\s₽$/, '').replaceAll('\u00a0', ' '));
    const details = await page.locator('#builderContext').textContent();
    for (const value of item.parts) assert.ok(details.includes(value));
  }
  await page.close();
  console.log('PASS 8 home, catalog, variant, customization and MAX drafts');
}

async function checkRequests() {
  const page = await newPage();
  await page.goto(base + '/igrovoy-pk-do-100000.html');
  await page.click('#privacyAccept');
  const links = await page.locator('main a[href$="#build"]').evaluateAll(list => list.map(a => a.href));
  assert.equal(links.length, 2);
  assert.equal(links[0], links[1]);
  await page.goto(links[0]);
  assert.equal(await page.inputValue('#builderBudgetAmount'), '100 000');
  const next = () => page.click('#builderNext');
  await page.click('[data-group=platform] [data-value=Intel]');
  await next();
  await next();
  await page.click('[data-group=goal] [data-value="Игры"]');
  await next();
  const comment = '<b>тихий ПК</b>\nUSB-C + Wi-Fi & 100%';
  await page.fill('#builderComment', comment);
  await next();
  const summary = await page.innerText('#builderSummary');
  assert.match(summary, /Максимальный бюджет: 100 000 ₽/);
  assert.match(summary, /<b>тихий ПК<\/b>/);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    document.execCommand = () => false;
  });
  await page.click('#builderCopyBtn');
  assert.match(await page.innerText('#builderStatus'), /Не удалось/);
  const draft = await page.inputValue('#builderText');
  assert.ok(draft.includes(comment));
  assert.ok(draft.includes(summary.match(idPattern)[0]));
  const goals = () => page.evaluate(() => window.events.filter(e => e[1] === 'reachGoal').map(e => e[2]));
  assert.deepEqual(await goals(), ['builder_start', 'builder_summary', 'builder_copy_error']);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async t => { window.copied = t; } },
  }));
  await page.click('#builderCopyBtn');
  assert.equal(await page.evaluate(() => window.copied), draft);
  await next();
  assert.equal(message(await page.evaluate(() => window.target)), draft);
  assert.deepEqual(await goals(), ['builder_start', 'builder_summary', 'builder_copy_error', 'builder_copy', 'contact_telegram']);
  await page.goto(base + '/?selection=unknown&budget=1#build');
  assert.equal(await page.inputValue('#builderBudgetAmount'), '150 000');
  assert.equal(await page.isVisible('#builderContext'), false);
  const builds = JSON.parse(await readFile('src/data/real-builds.json', 'utf8'));
  for (const build of builds) {
    await page.goto(base + '/sborki/' + build.slug + '.html');
    const href = await page.locator('main .product-primary').getAttribute('href');
    await page.goto(base + href);
    const context = await page.innerText('#builderContext');
    assert.equal(await page.inputValue('#builderBudgetAmount'), '');
    assert.equal(await page.locator('[data-group=platform] [aria-pressed=true]').textContent(),
      build.cpu.startsWith('Intel') ? 'Intel' : 'AMD');
    for (const value of [build.cpu, build.gpu, build.slug + '.html']) assert.ok(context.includes(value), value);
  }
  await page.close();
  console.log('PASS budget, draft ID, copy failure/success, blocked chat and portfolio', builds.length);
}

try {
  await checkMobile();
  await checkModels();
  await checkRequests();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
