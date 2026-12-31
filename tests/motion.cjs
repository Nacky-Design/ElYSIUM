const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:4174/';

async function check(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: mobile,
    isMobile: mobile,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.addInitScript(() => {
    window.motionEvents = [];
    document.addEventListener('animationstart', (event) => {
      const el = event.target;
      if (
        el.matches(
          '.el-scene, .el-scene *, .el-copy h1 span, .el-person, .el-menu > *, .el-soon, .el-location, .el-service, .el-profile h1',
        )
      ) {
        window.motionEvents.push([
          el.matches('.el-person') ? 'card' : event.animationName,
          getComputedStyle(el).animationDelay,
        ]);
      }
    });
  });
  const atCatalogue = () =>
    page.waitForFunction(() => {
      const section = document.querySelector('#masters');
      const goal =
        section.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(section).scrollMarginTop);
      return Math.abs(scrollY - Math.min(goal, document.documentElement.scrollHeight - innerHeight)) < 1;
    });
  const events = () => page.evaluate(() => window.motionEvents);
  const settle = () =>
    page.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.allSettled(document.getAnimations().map((a) => a.finished));
    });
  await page.goto(base);
  await settle();
  assert.deepEqual(await events(), [
    ['el-unfold', '0.09s'],
    ['el-unfold', '0.23s'],
  ]);
  if (mobile) {
    await page.tap('[data-el=menu]');
    await settle();
    assert.deepEqual(
      (await events()).slice(2).map((e) => e[1]),
      ['0s', '0.06s', '0.12s', '0.18s'],
    );
    await page.tap('.el-menu a[href="#masters"]');
  } else {
    const nav = page.locator('.el-nav a').first();
    await nav.hover();
    await settle();
    assert.equal(await nav.evaluate((el) => getComputedStyle(el, '::after').opacity), '1');
    await nav.click();
  }
  await page.waitForURL('**/#masters');
  await atCatalogue();
  if (mobile) {
    for (const el of await page.locator('.el-person').all()) {
      await el.evaluate((e) => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await settle();
    }
  }
  await settle();
  const cards = async () => (await events()).filter((e) => e[0] === 'card').map((e) => e[1]);
  assert.deepEqual(
    await cards(),
    mobile ? Array(5).fill('0s') : ['0s', '0.105s', '0.21s', '0.315s', '0.42s'],
  );
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.click('.el-next');
  await atCatalogue();
  await settle();
  assert.equal((await cards()).length, 5);
  const before = await page.evaluate(() => scrollY);
  await page.click('#maria .el-name');
  await page.waitForURL('**/maria.html');
  await page.click('.el-back');
  await page.waitForURL('**/index.html#maria');
  await settle();
  assert.equal(await page.evaluate(() => scrollY), before);
  assert.deepEqual(await events(), []);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(base);
  await page.click('.el-next');
  await settle();
  assert.deepEqual(await events(), []);
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
  assert.deepEqual(errors, []);
  console.log(mobile ? '390' : '1440', 'motion OK');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await check(browser, false);
    await check(browser, true);
  } finally {
    await browser.close();
  }
})();
