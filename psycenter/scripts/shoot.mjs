// Снимки страницы для проверки вёрстки: node scripts/shoot.mjs <url> <prefix> [widths]
import { chromium } from 'playwright';
const [url = 'http://localhost:3100/', prefix = 'shots/page', widths = '1440,390'] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium',
});
for (const w of widths.split(',').map(Number)) {
  const page = await browser.newPage({
    viewport: { width: w, height: w > 800 ? 900 : 844 },
    deviceScaleFactor: 1,
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${prefix}-${w}-fold.png` });
  await page.screenshot({ path: `${prefix}-${w}-full.png`, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  process.stdout.write(`${w} переполнение: ${overflow}\n`);
  await page.close();
}
await browser.close();
