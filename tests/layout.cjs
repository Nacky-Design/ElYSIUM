const { chromium } = require('playwright');
const fs = require('node:fs');
const base = process.argv[2] || 'http://127.0.0.1:4174/';
const out = process.argv[3] || 'screens';
async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  fs.mkdirSync(out, { recursive: true });
  try {
    for (const width of [320, 375, 390, 414, 768, 1024, 1280, 1366, 1440, 1920, 2560]) {
      const capture = width === 390 || width === 1440;
      const height = { 1366: 768, 1440: 900, 1920: 1080, 2560: 1080 }[width] || (width < 500 ? 844 : 1000);
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: capture ? 2 : 1,
        hasTouch: width <= 768,
        isMobile: width < 500,
      });
      const issues = [];
      page.on('request', (request) => {
        if (request.resourceType() === 'media' || request.url().endsWith('.mp4')) {
          issues.push('Unexpected media request: ' + request.url());
        }
      });
      page.on('pageerror', (err) => issues.push(err.message));
      page.on('response', (r) => {
        if (r.status() >= 400) issues.push(r.status() + ' ' + r.url());
      });
      await page.addInitScript(() => {
        window.shifts = 0;
        new PerformanceObserver((entries) => {
          for (const entry of entries.getEntries()) if (!entry.hadRecentInput) window.shifts += entry.value;
        }).observe({ type: 'layout-shift', buffered: true });
      });
      for (const name of ['index', 'maria']) {
        issues.length = 0;
        const response = await page.goto(new URL(name + '.html', base).href);
        if (!response.ok()) throw Error(response.status() + ' ' + response.url());
        await page.evaluate(async () => {
          document.querySelectorAll('img[loading=lazy]').forEach((i) => (i.loading = 'eager'));
          await Promise.all([
            document.fonts.ready,
            ...Array.from(document.images, (i) => i.decode().catch(() => {})),
          ]);
        });
        // Capture the final design only after the introductory sequence settles.
        await page.evaluate(async () => {
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
        });
        const result = await page.evaluate(() => ({
          viewport: innerWidth,
          overflow: document.documentElement.scrollWidth - innerWidth,
          shifts: window.shifts,
          broken: Array.from(document.images)
            .filter((i) => !i.naturalWidth)
            .map((i) => i.src),
          title: document.querySelector('h1')?.innerText,
        }));
        const margin = await page.locator('main').evaluate((el) => el.getBoundingClientRect().left);
        if (width >= 1000 && Math.abs(margin - Math.min(64, Math.max(40, width / 30))) > 1) {
          issues.push('Unexpected desktop margin ' + margin);
        }
        if (name === 'index') {
          const hero = await page.locator('.el-scene').boundingBox();
          if (Math.abs(hero.x) > 1 || Math.abs(hero.width - width) > 1) issues.push('Hero width');
          const actions = await page.locator('.el-hero .el-actions').boundingBox();
          if (width >= 1000 && actions.y + actions.height > height) issues.push('Buttons below fold');
          const isStatic = await page.evaluate(() => {
            const img = document.querySelector('.el-scene img');
            return (
              img?.naturalWidth === 1920 &&
              img.naturalHeight === 1080 &&
              !document.querySelector('.el-hero video, .el-hero .motion')
            );
          });
          if (!isStatic) issues.push('Expected a static Full HD hero');
          if (width === 1920) await page.screenshot({ path: out + '/index-1920.png' });
        }
        if (capture) await page.screenshot({ path: out + '/' + name + '-' + width + '.png', fullPage: true });
        console.log(width, name, JSON.stringify(result), issues);
        if (
          result.viewport !== width ||
          result.overflow ||
          result.broken.length ||
          issues.length ||
          !result.title ||
          result.shifts > 0.01
        )
          process.exitCode = 1;
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
