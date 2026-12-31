const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:4174/';
const settle = (page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.allSettled(document.getAnimations().map((a) => a.finished));
  });

async function desktop(browser) {
  const page = await browser.newPage();
  await page.goto(base);
  const nav = page.locator('.el-nav');
  const items = nav.locator(':scope > *');
  const programs = items.nth(1);
  await settle(page);
  for (const width of [1000, 1024, 1280, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    const box = await nav.boundingBox();
    assert(Math.abs(box.x + box.width / 2 - width / 2) < 1);
    assert.equal(await page.locator('.el-mobile:visible').count(), 0);
    const brand = await page.locator('header .el-brand').boundingBox();
    const place = await page.locator('header .el-place').boundingBox();
    assert(brand.x + brand.width < box.x && place.x > box.x + box.width);
    assert(box.height <= 48);
  }

  // Inspect the real pseudo-element transition at multiple points in time.
  await page.setViewportSize({ width: 1440, height: 900 });
  const before = await programs.boundingBox();
  await programs.hover();
  const frames = await programs.evaluate((link) => {
    const line = getComputedStyle(link, '::after');
    const fade = link.getAnimations({ subtree: true }).find((a) => a.transitionProperty === 'opacity');
    fade.pause();
    const samples = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      fade.currentTime = t * fade.effect.getComputedTiming().endTime;
      return [Number(line.opacity), line.width, line.left, line.transform, line.scale];
    });
    fade.finish();
    return samples;
  });
  assert.equal(frames[0][0], 0);
  assert.equal(frames.at(-1)[0], 1);
  for (const [i, [opacity, ...geometry]] of frames.entries()) {
    assert.deepEqual(geometry, frames[0].slice(1));
    assert.equal(geometry[2], 'none');
    assert.equal(geometry[3], 'none');
    if (i) assert(opacity > frames[i - 1][0]);
  }
  assert.deepEqual(await programs.boundingBox(), before);
  console.log('Stroke at 0, 25, 50, 75, 100%', frames);
  const last = await items.last().boundingBox();
  await page.mouse.move(last.x + last.width / 2, last.y + 20, { steps: 8 });
  await settle(page);
  const lines = () =>
    items.evaluateAll((links) => links.map((el) => Number(getComputedStyle(el, '::after').opacity)));
  assert.deepEqual(await lines(), [0, 0, 0, 0, 1]);
  await page.mouse.move(0, 180);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await settle(page);
  assert.equal(await items.first().evaluate((el) => el.matches(':focus-visible')), true);
  assert.deepEqual(await lines(), [1, 0, 0, 0, 0]);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.locator('#notice[open]').waitFor();
  await page.keyboard.press('Escape');
  assert(await items.nth(2).evaluate((el) => el.matches(':focus-visible')));
  await page.close();
}

async function mobile(browser) {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const button = page.locator('[data-el=menu]');
  const menu = page.locator('#menu');
  const close = menu.locator('[data-el=close]');
  await page.goto(base);
  await button.tap();
  await settle(page);
  assert.equal(await menu.locator('nav a').count(), 2);
  assert.equal(await menu.locator('.el-soon li').count(), 3);
  assert.equal(await menu.locator('[data-el=notice]').count(), 0);
  assert(await close.evaluate((el) => el === document.activeElement));
  assert.deepEqual(await close.boundingBox(), await button.boundingBox());
  await page.keyboard.press('Tab');
  assert(
    await menu
      .locator('nav a')
      .first()
      .evaluate((el) => el === document.activeElement),
  );
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  assert(await button.evaluate((el) => el === document.activeElement));
  await button.tap();
  await settle(page);
  await page.touchscreen.tap(180, 720);
  await menu.waitFor({ state: 'hidden' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 375, 390, 414, 768, 999]) {
    await page.setViewportSize({ width, height: width === 768 ? 360 : 844 });
    await button.tap();
    const box = await menu.boundingBox();
    assert.equal(box.width, width);
    assert.equal(box.y, 0);
    assert(
      await menu.evaluate(
        (el) => el.scrollWidth === el.clientWidth && !el.getAnimations({ subtree: true }).length,
      ),
    );
    assert.equal(await menu.locator('.el-soon').isVisible(), true);
    await close.tap();
    assert(await button.evaluate((el) => el === document.activeElement));
  }
  await button.tap();
  await page.setViewportSize({ width: 1024, height: 768 });
  await menu.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 390, height: 844 });
  await button.tap();
  await menu.locator('a[href="maria.html#programs"]').tap();
  await page.waitForURL('**/maria.html#programs');
  await page.evaluate(() => scrollTo(0, 0));
  await button.tap();
  await menu.locator('a[href="index.html#masters"]').tap();
  await page.waitForURL('**/index.html#masters');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, timeout: 15000 });
  try {
    await desktop(browser);
    await mobile(browser);
    console.log('Navigation OK');
  } finally {
    await browser.close();
  }
})();
