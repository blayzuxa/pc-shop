import assert from 'node:assert/strict';

const tradeInPath = '/trade-in-kompyuterov-krasnodar.html';
const ownPartsPath = '/sborka-pk-krasnodar.html#own-parts';
const normalized = value => value.replace(/\s+/g, ' ').trim();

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
  const prices = ['от 3 000 ₽', '2 000 ₽', 'от 5 000 ₽', 'по согласованию'];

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
      const box = await note.boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1, `${path}: Trade-in note is clipped at ${width}px`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${path}: horizontal overflow at ${width}px`);
    }

    await page.goto(base + '/', { waitUntil: 'load' });
    const holiday = normalized(await page.locator('.holiday-notice').innerText());
    assert.match(holiday, /мастерская закрыта 1–7 января/);
    assert.match(holiday, /Заявки принимаются дистанционно/);
    assert.match(holiday, /возобновляется с 8 января/);
    assert.equal(await page.locator('.builder-own-parts a').getAttribute('href'), ownPartsPath);

    await page.goto(base + '/sborka-pk-krasnodar.html', { waitUntil: 'load' });
    const ownParts = page.locator('#own-parts');
    assert.equal(await ownParts.count(), 1);
    assert.equal(await ownParts.isVisible(), true);
    const ownPartsText = normalized(await ownParts.innerText());
    for (const price of prices) assert.ok(ownPartsText.includes(price), `Missing own-parts price: ${price}`);
    assert.match(ownPartsText, /Стандартная сборка/);
    assert.match(ownPartsText, /Установка и настройка системы/);
    assert.match(ownPartsText, /Сборка и настройка под ключ/);
    assert.match(ownPartsText, /Сложные работы/);
    assert.match(ownPartsText, /Цены указаны за работы/);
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
    assert.ok(upgradeText.includes('Стоимость работ зависит от объёма и согласуется заранее'));
    assert.ok(!upgradeText.includes('Диагностика бесплатно'));
    assert.ok(!/чистка[^.]*ноутбук/i.test(upgradeText));
    assert.ok(await page.locator(`a[href="${ownPartsPath}"]`).count() >= 2);
    assert.ok((await page.locator('a[href="/vykup-videokart-i-komplektuyushchih-krasnodar.html"]').count()) >= 2);

    await page.goto(base + '/vykup-videokart-i-komplektuyushchih-krasnodar.html', { waitUntil: 'load' });
    assert.equal(await page.locator(`#trade-in a[href="${ownPartsPath}"]`).count(), 1);
    await context.close();
  }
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
