import assert from 'node:assert/strict';

// URLSearchParams.get would silently turn a raw '+' into a space.
export function telegramMessage(href) {
  const prefix = 'https://t.me/Scout_PC?text=';
  assert.ok(href.startsWith(prefix));
  const raw = href.slice(prefix.length);
  assert.doesNotMatch(raw, /\+/);
  assert.match(raw, /%20/);
  assert.match(raw, /%0A/);
  const text = decodeURIComponent(raw);
  assert.equal(href, new URL(prefix + encodeURIComponent(text)).href);
  return text;
}

export async function checkOrderBuilders(browser, base) {
  const cases = [
    { path: '/sborki/9800x3d-rtx-5080.html?utm_source=telegram', homeViaCase: true, source: 'Telegram (метка ссылки)' },
    { path: '/sborka-pk-krasnodar.html#build', referer: 'https://yandex.ru/search/?text=synthetic', source: 'Яндекс (сайт перехода)' },
  ];
  for (const width of [390, 1366]) {
    for (const order of cases) {
      for (const consent of [true, false]) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        try {
          await context.route('**/mc.yandex.ru/**', route =>
            route.fulfill({ contentType: 'application/javascript', body: '' }));
          await context.route(/^https:\/\/(t\.me|max\.ru)\//, route => route.abort());
          await context.addInitScript(() => {
            window.__testMetrics = [];
            window.ym = (...event) => window.__testMetrics.push(event);
            window.open = url => { window.__testTelegram = url; return null; };
          });
          const page = await context.newPage();
          const response = await page.goto(base + order.path, { referer: order.referer });
          assert.equal(response?.status(), 200);
          await page.locator(consent ? '#privacyAccept' : '#privacyDecline').click();
          if (order.homeViaCase) {
            await page.locator('main').getByRole('link', { name: 'Рассчитать похожую сборку' }).click();
            await page.waitForURL(base + '/?selection=9800x3d-rtx-5080#build');
          }
          // With no consent a source detected on this page is usable only in this page's draft.
          const source = consent || !order.homeViaCase ? order.source : 'Не определён';
          const lead = await page.evaluate(() => JSON.parse(sessionStorage.getItem('scoutpc_lead_source_v1')));
          if (consent) {
            assert.equal(lead?.label, order.source.split(' (')[0]);
            assert.equal(lead?.via, order.homeViaCase ? 'utm' : 'referrer');
            assert.deepEqual(Object.keys(lead).sort(), ['label','savedAt','via']);
          } else {
            assert.equal(lead, null);
          }

          const contextName = `${order.path} at ${width}px, consent=${consent}`;
          const next = page.locator('#builderNext');
          const checkStep = async step => assert.equal(
            await page.locator('#build .builder-step.active').getAttribute('data-step'), String(step), contextName,
          );
          await checkStep(1);
          if (order.homeViaCase) {
            assert.equal(await page.locator('[data-group="platform"] [aria-pressed=true]').textContent(), 'AMD');
          } else {
            await next.click();
            await checkStep(1);
          }
          await page.locator('#build [data-group="platform"] [data-value="AMD"]').click();
          await next.click();
          await checkStep(2);
          const amount = page.locator('#builderBudgetAmount');
          await amount.fill('10000');
          assert.equal(await next.isDisabled(), true, contextName);
          await amount.fill('240000');
          await amount.blur();
          await page.locator('#builderBudgetExtra [data-value="10000"]').click();
          await next.click();
          await checkStep(3);
          await page.locator('#build [data-group="goal"] [data-value="Игры"]').click();
          await next.click();
          await checkStep(4);
          await page.locator('#build [data-group="rgb"] [data-value="Сдержанная / без подсветки"]').click();
          const comment = 'Ryzen 7 9800X3D + RTX 5080, 32 ГБ ОЗУ & Wi-Fi, 5% #1? 100 ₽ 🚀 O\'Brien';
          await page.locator('#builderComment').fill(comment);
          await next.click();
          await checkStep(5);
          const expectText = [
            'Платформа: AMD', 'Бюджет: 240 000 ₽', 'Максимальный бюджет: 250 000 ₽',
            'Задача: Игры', 'Подсветка: Сдержанная / без подсветки',
            'Пожелания: ' + comment, 'Источник перехода: ' + source,
          ];
          const checkText = (text) => {
            for (const value of expectText) assert.ok(text.includes(value), `${contextName}: missing ${value}`);
            assert.doesNotMatch(text, /utm_source|synthetic/, contextName);
          };
          const summary = await page.locator('#builderSummary').innerText();
          checkText(summary);
          const id = summary.match(/SP-[A-F0-9]{20}/)?.[0];
          assert.ok(id);
          if (order.homeViaCase) assert.ok(summary.includes('9800x3d-rtx-5080'));
          const events = () => page.evaluate(() => window.__testMetrics.filter(event => event[1] === 'reachGoal'));
          const expected = names => consent ? names.map(name => [112081790, 'reachGoal', name]) : [];
          assert.deepEqual(await events(), expected(['builder_start', 'builder_summary']), contextName);
          await next.click();
          const href = await page.evaluate(() => window.__testTelegram);
          const text = telegramMessage(href);
          assert.equal(text, await page.inputValue('#builderText'));
          checkText(text);
          assert.ok(text.includes(id));
          assert.ok(await page.locator('#builderRecovery').isVisible());
          assert.deepEqual(await events(), expected(['builder_start', 'builder_summary', 'contact_telegram']), contextName);
        } finally {
          await context.close();
        }
      }
    }
  }
  console.log('PASS both order builders, incoming source, validation, Telegram payload, and Metrika consent on desktop and mobile');
}

export async function checkBuybackForm(browser, base, width) {
  const context = await browser.newContext({ viewport: { width, height: 844 } });
  try {
    await context.route(/^https:\/\/(t\.me|max\.ru)\//, route => route.abort());
    const page = await context.newPage();
    await page.goto(base + '/vykup-videokart-i-komplektuyushchih-krasnodar.html#estimate');
    await page.locator('#privacyDecline').click();
    const form = page.locator('#buyback-form');
    await page.locator('#prepare-request').click();
    assert.equal(await page.locator('#request-result').isVisible(), false);
    await form.locator('[name=category]').selectOption({ label: 'Видеокарты' });
    await form.locator('[name=model]').fill('GeForce RTX 3070');
    const condition = 'Полный комплект + коробка\nЧек & гарантия, скидка 5%';
    await form.locator('[name=condition]').fill(condition);
    await form.locator('[name=price]').fill('15000');
    await form.locator('[name=tradein]').check();
    await page.locator('#prepare-request').click();
    assert.equal(await page.locator('#request-result').isVisible(), true);
    const text = await page.locator('#request-text').inputValue();
    assert.match(text, /SP-[A-F0-9]{20}/);
    await page.locator('#prepare-request').click();
    assert.equal(await page.locator('#request-text').inputValue(), text);
    for (const field of ['Видеокарты', 'GeForce RTX 3070', condition, '15000 ₽', 'Trade-in: интересует']) {
      assert.ok(text.includes(field), field);
    }
    assert.equal(await page.locator('#request-telegram').getAttribute('href'), 'https://t.me/Scout_PC');
  } finally {
    await context.close();
  }
  console.log('PASS buyback form validation and draft', width);
}
