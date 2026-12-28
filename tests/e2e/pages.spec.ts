import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
const pages = [
  ...new Set([
    ...[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname),
    '/crewdeck/privacy',
    '/crewdeck/terms',
  ]),
];

for (const path of pages) {
  test(`${path} loads and reloads cleanly`, async ({ page, baseURL }) => {
    const problems: string[] = [];
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('response', (response) => {
      if (response.url().startsWith(baseURL!) && response.status() >= 400) {
        problems.push(`${response.status()} ${response.url()}`);
      }
    });

    expect((await page.goto(path))?.status()).toBe(200);
    expect((await page.reload())?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.locator('h1')).toHaveCount(1);

    // Force every lazy photo to load, then look for broken ones.
    const broken = await page.evaluate(async () => {
      const images = [...document.querySelectorAll<HTMLImageElement>('main img[src], footer img')];
      const local = images.filter((image) => image.src.startsWith(location.origin));
      local.forEach((image) => (image.loading = 'eager'));
      const results = await Promise.all(
        local.map((image) =>
          image.decode().then(
            () => '',
            () => image.src,
          ),
        ),
      );
      return results.filter(Boolean);
    });
    expect(broken).toEqual([]);
    const overflow = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.querySelector('.page')!;
      return scrollWidth - clientWidth;
    });
    expect(overflow).toBe(0);
    expect(problems).toEqual([]);
  });
}

for (const path of [
  '/',
  '/projects',
  '/projects/the-garland-building',
  '/gallery',
  '/get-a-quote',
  '/crewdeck',
  '/crewdeck/privacy',
  '/crewdeck/terms',
]) {
  test(`${path} has no serious accessibility violations`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    // Reveal hidden sections so their content is checked too.
    await page.addStyleTag({
      content: '[data-reveal]{opacity:1!important;transform:none!important}',
    });
    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations.filter(
      ({ impact }) => impact === 'serious' || impact === 'critical',
    );
    expect(serious.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
  });
}
