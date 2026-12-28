import { expect, test } from '@playwright/test';

const FORM_ENDPOINT = 'https://formspree.io/**';

test('navigation reaches every main page', async ({ page, isMobile }) => {
  await page.goto('/');
  for (const [label, path] of [
    ['Projects', '/projects'],
    ['Gallery', '/gallery'],
    ['Get a Quote', '/get-a-quote'],
    ['Services', '/#services'],
  ]) {
    if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
    const area = isMobile
      ? page.getByRole('navigation', { name: 'Mobile' })
      : page.locator('header');
    await area.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(path);
  }
  await expect(page.locator('#services')).toBeInViewport();
});

test('mobile menu closes with its button and with Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only');
  await page.goto('/projects');
  await page.evaluate(() => window.scrollTo(0, 800));
  const menu = page.getByRole('navigation', { name: 'Mobile' });

  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menu).toBeVisible();
  await page.getByRole('button', { name: 'Close menu' }).click();
  await expect(menu).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(800);

  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('back button returns to a visible page', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('link', { name: /David Zwirner/ }).click();
  await expect(page).toHaveURL('/projects/david-zwirner-los-angeles');
  await page.goBack();
  await expect(page.locator('[data-page-transition]')).toHaveCSS('opacity', '0');
});

test('project filters show one category at a time', async ({ page }) => {
  await page.goto('/projects');
  const cards = page.locator('[data-category]:visible');
  await expect(cards).toHaveCount(33);
  await page.getByRole('button', { name: 'Hospitality' }).click();
  await expect(cards).toHaveCount(2);
  await expect(page.getByText('Showing 2 Hospitality projects')).toBeVisible();
  await cards.first().click();
  await expect(page).toHaveURL(/\/projects\/.+/);
  await page.goBack();
  await expect(cards).toHaveCount(2);
  await page.getByRole('button', { name: /^All/ }).click();
  await expect(cards).toHaveCount(33);
});

test('photo viewer steps through a project and returns focus', async ({ page }) => {
  await page.goto('/projects/warby-parker-venice');
  const photo = page.locator('a[data-lightbox]').first();
  await photo.scrollIntoViewIfNeeded();
  await photo.click();
  const viewer = page.getByRole('dialog');
  await expect(viewer.locator('img')).toBeVisible();
  await expect(viewer.getByText('photo 1 of 3')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(viewer.getByText('photo 2 of 3')).toBeVisible();
  await viewer.getByRole('button', { name: 'Previous photo' }).click();
  await viewer.getByRole('button', { name: 'Previous photo' }).click();
  await expect(viewer.getByText('photo 3 of 3')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(photo).toBeFocused();
});

test('every project page leads to the next one', async ({ page }) => {
  await page.goto('/projects/david-zwirner-los-angeles');
  await page.getByRole('link', { name: /Next project/ }).click();
  await expect(page).toHaveURL('/projects/the-garland-building');
});

test('gallery holds every photo, grouped by building', async ({ page }) => {
  await page.goto('/gallery');
  await expect(page.locator('[data-lightbox-group]')).toHaveCount(38);
  await expect(page.locator('a[data-lightbox]')).toHaveCount(405);
  const group = page.locator('[data-lightbox-group]').first();
  await expect(group.locator('a[data-lightbox]:visible')).toHaveCount(3);
  await group.locator('summary').click();
  await expect(group.locator('a[data-lightbox]:visible')).toHaveCount(10);
  await group.getByRole('link', { name: /View project/ }).click();
  await expect(page).toHaveURL('/projects/david-zwirner-los-angeles');
});

test('gallery downloads only the photos near the screen', async ({ page }) => {
  let photos = 0;
  page.on('request', (request) => (photos += Number(request.url().includes('/images/'))));
  await page.goto('/gallery', { waitUntil: 'networkidle' });
  expect(photos).toBeLessThan(45);
});

test('phones always show call and quote buttons', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only');
  await page.goto('/projects/method-studios');
  const bar = page.getByRole('navigation', { name: 'Contact' });
  await expect(bar.getByRole('link', { name: 'Call Us' })).toHaveAttribute('href', /^tel:/);
  await bar.getByRole('link', { name: 'Get a Quote' }).click();
  await expect(page).toHaveURL('/get-a-quote');
});

test('home page statistics count up to their final values', async ({ page }) => {
  await page.goto('/');
  const values = page.locator('[data-count-to]');
  await values.first().scrollIntoViewIfNeeded();
  await expect(values).toHaveText(['33+', '840+', '12M+', '0.8', '95%']);
});

test.describe('quote form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/get-a-quote');
    await page.getByLabel('Full name').pressSequentially('Jane4 Smith');
    await page.getByLabel('Email').fill('jane@example.com');
    await page.getByLabel('Phone').pressSequentially('6615550100');
    await page.getByLabel('Service needed').selectOption('Full Scope');
  });

  test('formats input, sends the request, and thanks the visitor', async ({ page }) => {
    let sent: Record<string, string> = {};
    await page.route(FORM_ENDPOINT, (route) => {
      sent = route.request().postDataJSON();
      return route.fulfill({ json: { ok: true } });
    });
    await page.getByRole('button', { name: /Send Request/ }).click();
    await expect(page.getByText('Request received.')).toBeVisible();
    await expect(page.getByText('Thanks, Jane')).toBeVisible();
    expect(sent).toEqual({
      _subject: 'New quote request from DMR website',
      _gotcha: '',
      name: 'Jane Smith',
      company: '',
      email: 'jane@example.com',
      phone: '(661) 555-0100',
      address: '',
      service: 'Full Scope',
      budget: '',
      message: '',
    });
  });

  test('shows an error and keeps the form when sending fails', async ({ page }) => {
    await page.route(FORM_ENDPOINT, (route) => route.fulfill({ status: 500 }));
    await page.getByRole('button', { name: /Send Request/ }).click();
    await expect(page.getByRole('alert')).toContainText('We could not send your request');
    await expect(page.getByLabel('Email')).toHaveValue('jane@example.com');
  });
});

test('old addresses redirect and keep the hash', async ({ page }) => {
  await page.goto('/All%20Projects.dc.html');
  await expect(page).toHaveURL('/projects');
  await page.goto(
    '/Project%20-%20N.%20Robertson%20Rehabilitation%20%26%20Performance%20Center.dc.html',
  );
  await expect(page).toHaveURL('/projects/n-robertson-rehabilitation-and-performance-center');
  await page.goto('/crewdeck/#main');
  await expect(page).toHaveURL('/crewdeck#main');
});

test('unknown addresses show the 404 page', async ({ page }) => {
  expect((await page.goto('/does/not/exist'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found.' })).toBeVisible();
});
