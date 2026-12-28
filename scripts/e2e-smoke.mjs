import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { checkBuybackForm, checkOrderBuilders, telegramMessage } from './e2e-order-builder.mjs';
import { checkBuybackGoal, checkGrowth } from './e2e-growth.mjs';

const base = process.env.SCOUTPC_TEST_BASE ?? 'http://127.0.0.1:4173';
const sitemap = await (await fetch(base + '/sitemap.xml')).text();
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
assert.ok(routes.length > 0 && routes.includes('/sborka-pk-krasnodar.html'));
const holidayNoticeActive = Date.now() < Date.parse('2027-01-08T00:00:00+03:00');
const anchors = new Map();
const orderTargets = new Set();
const browser = await chromium.launch({ headless: true, executablePath: process.env.SCOUTPC_CHROMIUM });
try {
  // Smoke-check all commercial routes on desktop and on a narrow smartphone.
  for (const [device, viewport] of [
    ['desktop', { width: 1366, height: 900 }],
    ['mobile', { width: 390, height: 844 }],
    ['small-mobile', { width: 320, height: 700 }],
  ]) {
    const context = await browser.newContext({ viewport, locale: 'ru-RU' });
    await context.addInitScript(() => localStorage.setItem('scoutpc_analytics_consent_v1', 'declined'));
    await context.route('**/mc.yandex.ru/**', route =>
      route.fulfill({ body: '', contentType: 'application/javascript' }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const path of routes) {
      const response = await page.goto(base + path, { waitUntil: 'load' });
      assert.equal(response?.status(), 200, device + ' ' + path + ': HTTP not 200');
      assert.ok((await page.title()).includes('ScoutPC'), device + ' ' + path + ': title missing');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width,
        device + ' ' + path + ': horizontal overflow');
      const holidayCount = await page.locator('.holiday-notice').count();
      assert.equal(holidayCount, holidayNoticeActive ? 1 : 0, device + ' ' + path + ': unexpected holiday notice state');
      if (holidayNoticeActive) {
        const holidayText = (await page.locator('.holiday-notice').innerText()).replace(/\s+/g, ' ');
        assert.match(holidayText, /мастерская закрыта 1–7 января 2027 года/);
        assert.match(holidayText, /Заявки принимаются дистанционно/);
        assert.match(holidayText, /возобновляется с 8 января 2027 года/);
      }
      if (path === '/' || path === '/sborka-pk-krasnodar.html') {
        const cta = page.locator('.hero-buttons a.btn-primary[href="#build"]');
        assert.equal(await cta.textContent(), 'Рассчитать стоимость ПК', device + ' ' + path);
      }
      if (device === 'desktop') {
        assert.doesNotMatch(await page.content(), /iden[\s-]+pc\b/i, path + ': unexpected FPS attribution');
        const { targetIds, links } = await page.evaluate(() => ({
          targetIds: Array.from(document.querySelectorAll('#build, #estimate'), el => el.id),
          links: Array.from(document.querySelectorAll('a[href]'), el => ({
            origin: el.origin, path: el.pathname, hash: el.hash,
          })),
        }));
        anchors.set(path, new Set(targetIds));
        for (const link of links) {
          if (link.origin === new URL(base).origin && ['#build', '#estimate'].includes(link.hash)) {
            orderTargets.add(link.path + link.hash);
          }
        }
      }
      if (device !== 'desktop' && await page.locator('#hamburger').count()) {
        await page.locator('#hamburger').click();
        // visibility transitions for 0.4s: wait for the rendered state, not the click tick.
        await page.waitForFunction(() => {
          const menu = document.getElementById('mobileMenuOverlay');
          return menu?.classList.contains('active') && getComputedStyle(menu).visibility === 'visible';
        }, null, { timeout: 3000 }).catch(error => {
          throw new Error(`${device} ${path}: mobile menu did not open`, { cause: error });
        });
        assert.equal(await page.locator('#hamburger').getAttribute('aria-expanded'), 'true');
        await page.locator('#mobileMenuClose').click();
        assert.equal(await page.locator('#hamburger').getAttribute('aria-expanded'), 'false');
        assert.equal(await page.evaluate(() => document.body.style.overflow), '',
          device + ' ' + path + ': body remains locked');
      }
    }
    assert.deepEqual(errors, [], device + ': uncaught script errors');
    console.log('PASS route navigation + mobile menu', device, routes.length);
    await context.close();
  }

  const auto = await browser.newPage({ reducedMotion: 'no-preference' });
  await auto.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await auto.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await auto.goto(base + '/');
  const currentSlide = () => auto.locator('#sliderDots [aria-pressed=true]').getAttribute('aria-label');
  assert.equal(await currentSlide(), 'Показать фото 1 из 8');
  await auto.clock.fastForward(5000);
  assert.equal(await currentSlide(), 'Показать фото 2 из 8');
  await auto.close();
  console.log('PASS automatic carousel advance');
  // Catalog and carousel regression checks.
  // Manual navigation must not race the 5-second automatic advance.
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  if (await page.locator('#privacyDecline').isVisible()) await page.locator('#privacyDecline').click();
  assert.equal(await page.locator('.pc-card').count(), 8);
  assert.equal(await page.locator('.pc-card .pc-model-link').count(), 8);
  assert.equal(await page.locator('.pc-card .consult-menu').count(), 8);
  assert.equal(await page.locator('.pc-fps .fps-sub').count(), 8);
  assert.ok((await page.locator('.pc-price').allTextContents()).every(s => /^\d{3}\s\d{3} ₽$/.test(s)));
  assert.equal(await page.locator('#amd-group .pc-card[data-budget="2"] .spec-value').filter({ hasText: '16 ГБ (2×8) DDR5 5600 МГц' }).count(), 1);
  const subs = await page.locator('.pc-fps .fps-sub').allInnerTexts();
  assert.ok(subs.every(s => s.includes('Средний FPS · Full HD')));
  assert.equal(await page.locator('.pc-card .fps-info').count(), 8);
  assert.equal(await page.locator('.pc-card .fps-popover li').count(), 80);
  const fpsDetail = page.locator('#amd-group .fps-info-wrap').first();
  await fpsDetail.locator('.fps-info').click();
  assert.equal(await fpsDetail.evaluate(el => el.classList.contains('open')), true);
  await fpsDetail.locator('.fps-info').click();
  assert.equal(await fpsDetail.evaluate(el => el.classList.contains('open')), false);
  const warranty = page.locator('.hero-stat-value[data-count="12"]');
  assert.equal(await warranty.innerText(), '12');
  assert.equal(await warranty.getAttribute('data-static'), 'true');

  await page.locator('.tab-btn[data-tab="intel"]').click();
  assert.equal(await page.locator('#intel-group').evaluate(el => getComputedStyle(el).display !== 'none'), true);
  await page.locator('.budget-btn[data-budget="1"]').click();
  assert.equal(await page.locator('#intel-group .pc-card:not(.budget-hidden)').count(), 1);
  await page.locator('.tab-btn[data-tab="amd"]').click();
  assert.equal(await page.locator('#amd-group .pc-card:not(.budget-hidden)').count(), 1);

  assert.equal(await page.locator('#prevSlide').evaluate(el => el.tagName), 'BUTTON');
  assert.equal(await page.locator('#nextSlide').evaluate(el => el.tagName), 'BUTTON');
  assert.equal(await page.locator('#sliderDots button').count(), 8);
  await page.locator('#nextSlide').click();
  assert.equal(await page.locator('#sliderDots button[aria-pressed="true"]').count(), 1);
  assert.equal(await page.locator('#sliderDots button[aria-pressed="true"]').first().getAttribute('aria-label'),
    'Показать фото 2 из 8');
  await page.locator('#sliderDots button').nth(3).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#sliderDots button[aria-pressed="true"]').first().getAttribute('aria-label'),
    'Показать фото 4 из 8');
  console.log('PASS catalog, warranty, FPS details, accessible carousel');
  const fullCatalog = page.getByRole('link', { name: /Смотреть все сборки/ });
  await fullCatalog.click();
  await page.waitForURL('**/catalog.html');
  const list = page.locator('.full-catalog-card:visible');
  assert.equal(await list.count(), 8);
  const prices = await list.locator('.catalog-price').allTextContents();
  assert.deepEqual(prices.map(price => Number(price.replace(/[^0-9]/g, ''))),
    [105000, 108000, 145000, 145000, 192000, 197000, 305000, 317000]);
  for (const platform of ['amd', 'intel']) {
    await page.locator(`label:has(input[value="${platform}"])`).click();
    assert.equal(await list.count(), 4);
    assert.ok((await list.evaluateAll(cards => cards.map(card => card.dataset.platform))).every(value => value === platform));
    await list.first().locator('summary').click();
    assert.equal(await list.first().locator('details[open] dl div').count(), 10);
  }
  console.log('PASS full catalog link, filters, prices and FPS');

  await context.close();

  assert.deepEqual([...orderTargets].sort(), [
    '/#build', '/sborka-pk-krasnodar.html#build', '/vykup-videokart-i-komplektuyushchih-krasnodar.html#estimate',
  ]);
  for (const target of orderTargets) {
    const { pathname, hash } = new URL(target, base);
    assert.ok(anchors.get(pathname)?.has(hash.slice(1)), target);
  }
  console.log('PASS order links across sitemap', routes.length);
  await checkOrderBuilders(browser, base);
  for (const width of [390, 1366]) await checkBuybackForm(browser, base, width);
  await checkBuybackGoal(browser, base);
  await checkGrowth(browser, base);

  // Model CTA must carry actual series, not silently open a generic chat.
  const model = await browser.newPage();
  for (const series of ['start', 'gamer', 'pro', 'elite']) {
    await model.goto(base + '/scout-' + series + '.html', { waitUntil: 'domcontentloaded' });
    for (const selector of ['.product-actions .product-primary', '.product-cta-actions a:first-child']) {
      const href = await model.locator(selector).getAttribute('href');
      assert.ok(telegramMessage(href).toLowerCase().includes('scout ' + series));
    }
  }
  await model.goto(base + '/terms.html', { waitUntil: 'domcontentloaded' });
  assert.ok((await model.locator('meta[name="robots"]').getAttribute('content')).includes('noindex'));
  await model.close();
  console.log('PASS model CTAs, terms noindex');
} finally {
  await browser.close();
}
