import assert from 'node:assert/strict';

const tradeInPath = '/trade-in-kompyuterov-krasnodar.html';
const ownPartsPath = '/sborka-pk-krasnodar.html#own-parts';
const normalized = value => value.replace(/\s+/g, ' ').trim();
const holidayNoticeActive = Date.now() < Date.parse('2027-01-08T00:00:00+03:00');

export async function checkGrowth(browser, base) {
  const tradeInPages = [
    '/',
    '/igrovye-kompyutery-krasnodar.html',
    '/catalog.html',
    '/scout-start.html',
    '/scout-gamer.html',
    '/scout-pro.html',
    '/scout-elite.html',
    '/igrovoy-pk-do-100000.html',
    '/kompyutery-dlya-igr/rust.html',
    '/kompyutery-dlya-igr/cs2.html',
    '/kompyutery-dlya-igr/gta-5-rp.html',
    '/kompyutery-dlya-igr/cyberpunk-2077.html',
  ];
  const approvedPrices = [
    ['Подбор комплектующих', '500 ₽'],
    ['Диагностика ПК', '500 ₽'],
    ['Сборка компьютера', 'от 3 000 ₽'],
    ['Установка и настройка системы', '2 000 ₽'],
    ['Сборка и настройка под ключ', 'от 5 000 ₽'],
    ['Чистка системного блока', 'от 2 000 ₽'],
    ['Сложные сборки и модернизация', 'по согласованию'],
    ['Выкуп и Trade-in', 'индивидуальная оценка'],
  ];
  const ownPartsPrices = ['от 3 000 ₽', '2 000 ₽', 'от 5 000 ₽', 'по согласованию'];

  for (const [width, height] of [[390, 844], [1366, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'ru-RU' });
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
    await context.addInitScript(() => localStorage.setItem('scoutpc_analytics_consent_v1', 'declined'));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));

    for (const path of tradeInPages) {
      await page.goto(base + path, { waitUntil: 'load' });
      const note = page.locator('.tradein-note');
      assert.equal(await note.count(), 1, `${path}: expected one contextual Trade-in note at ${width}px`);
      assert.equal(await note.isVisible(), true, `${path}: Trade-in note is not visible at ${width}px`);
      assert.equal(await note.locator('a').getAttribute('href'), tradeInPath, path);
      assert.match(normalized(await note.innerText()), /старый ПК или комплектующие.*оценить и зачесть.*Условия Trade-in/i, path);
      const noteLink = await note.locator('a').evaluate(element => {
        const style = getComputedStyle(element);
        const range = document.createRange();
        range.selectNodeContents(element);
        return {
          color: style.color,
          decoration: style.textDecorationLine,
          background: style.backgroundImage,
          whiteSpace: style.whiteSpace,
          rects: [...range.getClientRects()].filter(rect => rect.width > 1).length,
        };
      });
      assert.deepEqual(noteLink, {
        color: 'rgb(219, 199, 255)',
        decoration: 'none',
        background: noteLink.background,
        whiteSpace: 'nowrap',
        rects: 1,
      }, `${path}: Trade-in link styling at ${width}px`);
      assert.match(noteLink.background, /linear-gradient/, `${path}: branded link underline at ${width}px`);
      const box = await note.boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1, `${path}: Trade-in note is clipped at ${width}px`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${path}: horizontal overflow at ${width}px`);
    }

    await page.goto(base + '/', { waitUntil: 'load' });
    assert.equal(await page.locator('.holiday-notice').count(), holidayNoticeActive ? 1 : 0);
    if (holidayNoticeActive) {
      const holiday = normalized(await page.locator('.holiday-notice').innerText());
      assert.match(holiday, /мастерская закрыта 1–7 января 2027 года/);
      assert.match(holiday, /Заявки принимаются дистанционно/);
      assert.match(holiday, /возобновляется с 8 января 2027 года/);
    }
    assert.equal(await page.locator('.builder-own-parts a').getAttribute('href'), ownPartsPath);
    const builderLink = await page.locator('.builder-own-parts a').evaluate(element => {
      const style = getComputedStyle(element);
      const range = document.createRange();
      range.selectNodeContents(element);
      return {
        color: style.color,
        decoration: style.textDecorationLine,
        whiteSpace: style.whiteSpace,
        rects: [...range.getClientRects()].filter(rect => rect.width > 1).length,
      };
    });
    assert.deepEqual(builderLink, {
      color: 'rgb(219, 199, 255)',
      decoration: 'none',
      whiteSpace: 'nowrap',
      rects: 1,
    }, `Builder prompt link styling at ${width}px`);

    await page.goto(base + '/sborka-pk-krasnodar.html', { waitUntil: 'load' });
    const publicPrices = await page.locator('#pricing-local .price-row').evaluateAll(rows => rows.map(row => ({
      name: row.querySelector('.price-row-name')?.textContent.replace(/\s+/g, ' ').trim(),
      value: row.querySelector('.price-row-value')?.textContent.replace(/\s+/g, ' ').trim(),
    })));
    for (const [label, value] of approvedPrices) {
      const matching = publicPrices.filter(row => row.name === label);
      assert.equal(matching.length, 1, `Expected one public price row for ${label}`);
      assert.equal(matching[0].value, value, `Wrong public price for ${label}`);
    }
    const ownParts = page.locator('#own-parts');
    assert.equal(await ownParts.count(), 1);
    assert.equal(await ownParts.isVisible(), true);
    const ownPartsText = normalized(await ownParts.innerText());
    for (const price of ownPartsPrices) assert.ok(ownPartsText.includes(price), `Missing own-parts price: ${price}`);
    assert.match(ownPartsText, /Сборка компьютера/);
    assert.match(ownPartsText, /Установка и настройка системы/);
    assert.match(ownPartsText, /Сборка и настройка под ключ/);
    assert.match(ownPartsText, /Сложные сборки и модернизация/);
    assert.match(ownPartsText, /Цены указаны за работы/);
    assert.equal(await ownParts.locator('.hero-buttons a').last().getAttribute('href'), '/catalog.html');
    assert.equal(await ownParts.locator('.hero-buttons a').last().innerText(), 'Цены на готовые ПК');
    for (const selector of ['.step-card p', '.price-row-tag', '.glass-card > .section-desc']) {
      const color = await ownParts.locator(selector).first().evaluate(element => getComputedStyle(element).color);
      assert.equal(color, 'rgba(255, 255, 255, 0.86)', `${selector}: secondary text contrast`);
    }
    assert.equal(await ownParts.locator('a[href="/trade-in-kompyuterov-krasnodar.html"]').count(), 1);
    assert.equal(await ownParts.locator('a[href="https://t.me/Scout_PC"]').count(), 1);
    for (const button of await ownParts.locator('.hero-buttons a').all()) {
      const fits = await button.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(element);
        const text = range.getBoundingClientRect();
        return text.left >= rect.left && text.right <= rect.right;
      });
      assert.equal(fits, true, `Own-parts button text is clipped at ${width}px`);
    }
    assert.equal(await page.locator('.builder-own-parts a').getAttribute('href'), ownPartsPath);
    assert.ok((await page.locator('#faq-local').textContent()).includes('Можно ли собрать ПК из комплектующих, которые я уже купил?'));
    assert.deepEqual(errors, [], `Uncaught script errors at ${width}px`);

    await page.goto(base + '/apgreyd-i-obsluzhivanie-pk-krasnodar.html', { waitUntil: 'load' });
    const upgradeText = normalized(await page.locator('body').innerText());
    assert.ok(upgradeText.includes('Апгрейд (модернизация) компьютера'));
    const upgradePrices = await page.locator('#pricing-local .price-row').evaluateAll(rows => rows.map(row => ({
      name: row.querySelector('.price-row-name')?.textContent.replace(/\s+/g, ' ').trim(),
      value: row.querySelector('.price-row-value')?.textContent.replace(/\s+/g, ' ').trim(),
    })));
    for (const [label, value] of approvedPrices.filter(([label]) =>
      ['Диагностика ПК', 'Чистка системного блока', 'Сложные сборки и модернизация'].includes(label))) {
      const matching = upgradePrices.filter(row => row.name === label);
      assert.equal(matching.length, 1, `Expected one upgrade price row for ${label}`);
      assert.equal(matching[0].value, value, `Wrong upgrade price for ${label}`);
    }
    assert.ok(!/1\s?500/.test(upgradeText), 'Old cleaning price remains on the upgrade page');
    assert.ok(!upgradeText.includes('Диагностика бесплатно'));
    assert.ok(!/чистка[^.]*ноутбук/i.test(upgradeText));
    assert.ok(await page.locator(`a[href="${ownPartsPath}"]`).count() >= 2);
    assert.ok((await page.locator('a[href="/vykup-videokart-i-komplektuyushchih-krasnodar.html"]').count()) >= 2);
    assert.equal(await page.locator('nav[aria-label="Другие услуги ScoutPC"] a').count(), 7);
    assert.equal(await page.locator('nav[aria-label="Другие услуги ScoutPC"] .btn').count(), 0);

    await page.goto(base + '/vykup-videokart-i-komplektuyushchih-krasnodar.html', { waitUntil: 'load' });
    assert.equal(await page.locator(`#trade-in a[href="${ownPartsPath}"]`).count(), 1);
    assert.equal(await page.locator('#trade-in .buyback-trade-links a').count(), 4);
    assert.equal(await page.locator('#trade-in .buyback-trade-links .btn').count(), 0);
    assert.equal(await page.locator('#trade-in .buyback-trade-links .trade-link-arrow').count(), 4);

    await page.goto(base + '/diagnostika-kompyutera-krasnodar.html', { waitUntil: 'load' });
    assert.ok(normalized(await page.locator('body').innerText()).includes('Диагностика ПК — 500 ₽'));
    await page.goto(base + '/chistka-kompyutera-krasnodar.html', { waitUntil: 'load' });
    const cleaningText = normalized(await page.locator('body').innerText());
    assert.ok(cleaningText.includes('Чистка системного блока — от 2 000 ₽'));
    assert.ok(!/1\s?500/.test(cleaningText), 'Old cleaning price remains on the cleaning page');
    for (const path of ['/skupka-kompyuterov-krasnodar.html', '/trade-in-kompyuterov-krasnodar.html']) {
      await page.goto(base + path, { waitUntil: 'load' });
      assert.ok(normalized(await page.locator('body').innerText()).includes('Выкуп и Trade-in — индивидуальная оценка'), path);
    }
    await context.close();
  }
  const expired = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  await expired.addInitScript(() => localStorage.setItem('scoutpc_analytics_consent_v1', 'declined'));
  await expired.route('**/*', route =>
    new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
  const expiredPage = await expired.newPage();
  await expiredPage.clock.install({ time: new Date('2027-01-08T00:01:00+03:00') });
  await expiredPage.goto(base + '/', { waitUntil: 'load' });
  assert.equal(await expiredPage.locator('.holiday-notice').count(), 0, 'holiday notice must remove itself after 7 January 2027');
  await expired.close();
  console.log('PASS growth offers, prices, holiday notice, service links and mobile clipping');
}

export async function checkBuybackGoal(browser, base) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  await context.route('**/*', route =>
    new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
  await context.addInitScript(() => {
    localStorage.removeItem('scoutpc_analytics_consent_v1');
    window.__growthMetrics = [];
    window.ym = (...args) => window.__growthMetrics.push(args);
  });
  const page = await context.newPage();
  try {
    await page.goto(base + '/vykup-videokart-i-komplektuyushchih-krasnodar.html', { waitUntil: 'load' });
    const form = page.locator('#buyback-form');
    const goals = () => page.evaluate(() =>
      window.__growthMetrics.filter(event => event[1] === 'reachGoal').map(event => event[2]));
    await page.locator('#prepare-request').click();
    assert.equal(await page.locator('#request-result').isVisible(), false);
    assert.deepEqual(await goals(), []);
    await form.locator('[name=category]').selectOption({ label: 'Видеокарты' });
    await form.locator('[name=model]').fill('GeForce RTX 3070');
    await form.locator('[name=condition]').fill('Исправна, полный комплект');
    await page.locator('#prepare-request').click();
    assert.equal(await page.locator('#request-result').isVisible(), true);
    assert.deepEqual(await goals(), [], 'buyback_prepare must stay consent-gated');
    await page.locator('#privacyAccept').click();
    await page.locator('#prepare-request').click();
    await page.locator('#prepare-request').click();
    assert.deepEqual(await goals(), ['buyback_prepare'], 'buyback_prepare should fire once per page view');
  } finally {
    await context.close();
  }
  console.log('PASS buyback_prepare after consent and once per draft');
}
