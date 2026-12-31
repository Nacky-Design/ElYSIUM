const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:4174/';

async function check(browser, touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: touch,
    hasTouch: touch,
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(10000);
  const activate = (locator) => (touch ? locator.tap() : locator.click());
  const link = page.locator('#maria .el-name');
  const rings = (locator) =>
    locator.evaluate((el) => [
      getComputedStyle(el).outlineStyle,
      getComputedStyle(el, '::after').outlineStyle,
    ]);
  const key = (k) => page.keyboard.press(k);
  const y = () => page.evaluate(() => window.scrollY);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await activate(page.locator('.el-next'));
  await page.waitForURL('**/#masters');
  const origin = await y();

  async function returned(keyboard, expectedY = origin) {
    await page.waitForURL(/#(maria|masters)$/);
    await page.waitForLoadState('load');
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    assert.equal(await y(), expectedY);
    assert.deepEqual(await rings(link), ['none', keyboard ? 'solid' : 'none']);
    if (keyboard) assert(await link.evaluate((el) => document.activeElement === el));
  }

  // Activate the portrait via its actual hit area, avoiding the separate video button.
  const portrait = await page.locator('#maria .el-cover').boundingBox();
  if (touch) await page.touchscreen.tap(portrait.x + 50, portrait.y + 60);
  else await page.mouse.click(portrait.x + 50, portrait.y + 60);
  await page.waitForURL('**/maria.html');
  await activate(page.locator('.el-back'));
  await returned(false);
  await activate(link);
  await page.waitForURL('**/maria.html');
  await page.goBack();
  await returned(false);

  async function dialog(button) {
    await activate(button);
    const modal = page.locator('dialog[open]');
    await modal.waitFor();
    await activate(modal.locator('[data-el=close]'));
    await modal.waitFor({ state: 'hidden' });
    assert.deepEqual(await rings(button), ['none', 'none']);
  }
  for (const button of await page.locator('.el-person button').all()) await dialog(button);
  await dialog(page.locator('.el-help button'));

  await page.locator('#maria .el-play').focus();
  await key('Tab');
  assert.deepEqual(await rings(link), ['none', 'solid']);
  const keyboardY = await y();
  await key('Enter');
  await page.waitForURL('**/maria.html');
  for (const button of await page.locator('.el-others button, .el-price button, .el-zoom').all()) {
    await dialog(button);
  }
  await page.locator('.el-thumb').first().focus();
  await key('ArrowRight');
  assert.equal(await page.locator('.el-thumb:focus[aria-pressed=true]').count(), 1);
  await page.locator('.el-zoom').press('Enter');
  await key('Escape');
  assert.equal(await page.locator('.el-zoom:focus-visible').count(), 1);
  await page.locator('.el-back').press('Enter');
  await returned(true, keyboardY);
  assert.deepEqual(errors, []);
  console.log(touch ? 'Touch' : 'Mouse', 'and keyboard OK');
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
