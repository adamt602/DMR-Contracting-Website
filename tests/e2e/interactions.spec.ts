import { expect, test, type Page } from '@playwright/test';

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

test('the hero text fades as the page scrolls', async ({ page }) => {
  await page.goto('/');
  const text = page.locator('[data-scroll-fade]');
  await expect(text).toHaveCSS('opacity', '1');
  await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
  await expect
    .poll(() => text.evaluate((element) => Number(getComputedStyle(element).opacity)))
    .toBeLessThan(0.9);
});

test('nothing moves with the page for people who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
  await expect(page.locator('[data-scroll-fade]')).toHaveCSS('opacity', '1');
});

test('back button returns to a visible page', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('link', { name: /David Zwirner/ }).click();
  await expect(page).toHaveURL('/projects/david-zwirner-los-angeles');
  await expect(page.getByRole('heading', { name: 'David Zwirner Los Angeles' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'David Zwirner Los Angeles' })).toBeVisible();
  // The photo that grew into the project page must not keep its temporary name.
  await expect(page.locator('[data-morph][style*="view-transition-name: project"]')).toHaveCount(0);
});

test('project filters show one category at a time', async ({ page }) => {
  await page.goto('/projects');
  const cards = page.locator('[data-category]:visible');
  await expect(cards).toHaveCount(33);
  await page.getByRole('button', { name: 'Hospitality' }).click();
  await expect(cards).toHaveCount(2);
  await expect(page.getByText('Showing 2 Hospitality projects')).toBeAttached();
  await cards.first().click();
  await expect(page).toHaveURL(/\/projects\/.+/);
  await page.goBack();
  await expect(cards).toHaveCount(2);
  await page.getByRole('button', { name: /^All/ }).click();
  await expect(cards).toHaveCount(33);
});

test('photo viewer steps through a project and returns focus', async ({ page }) => {
  await page.goto('/projects/warby-parker-venice');
  const photo = page.locator('a[data-photo-link]').first();
  await photo.scrollIntoViewIfNeeded();
  await photo.focus();
  await page.keyboard.press('Enter');
  const viewer = page.getByRole('dialog', { name: 'Photo viewer' });
  await expect(viewer.getByText('1 of 3', { exact: true })).toBeVisible();
  await expect(viewer.getByText('Warby Parker Venice, photo 1')).toBeVisible();
  // It takes focus, and then listens to the keyboard, once its opening animation has finished.
  await expect(viewer).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(viewer.getByText('2 of 3', { exact: true })).toBeVisible();
  await viewer.getByRole('button', { name: 'Previous photo' }).click();
  await viewer.getByRole('button', { name: 'Previous photo' }).click();
  await expect(viewer.getByText('3 of 3', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(photo).toBeFocused();
});

test('every project page leads to the next one', async ({ page }) => {
  await page.goto('/projects/david-zwirner-los-angeles');
  await page.getByRole('link', { name: /Next project/ }).click();
  await expect(page).toHaveURL('/projects/the-garland-building');
});

test.describe('gallery', () => {
  const wallPhotos = (page: Page) =>
    page
      .locator('[data-gallery-wall] a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));

  test.beforeEach(({ page }) => page.goto('/gallery'));

  test('shows different photos on every visit and after Shuffle', async ({ page }) => {
    const tiles = page.locator('[data-gallery-wall] a');
    await expect(tiles).toHaveCount(10);
    const first = await wallPhotos(page);
    await page.getByRole('button', { name: 'Shuffle photos' }).click();
    await expect.poll(() => wallPhotos(page)).not.toEqual(first);
    const second = await wallPhotos(page);
    await page.reload();
    await expect(tiles).toHaveCount(10);
    expect(await wallPhotos(page)).not.toEqual(second);
  });

  test('photos fade in when they are on screen', async ({ page }) => {
    await expect(page.locator('[data-gallery-wall] img').first()).toHaveCSS('opacity', '1');
  });

  test('reaches every photo exactly once', async ({ page }) => {
    const more = page.getByRole('button', { name: 'Show more photos' });
    await more.click();
    await expect(page.getByText('20 of 404 photos', { exact: true })).toBeVisible();
    await more.evaluate((button: HTMLButtonElement) => {
      while (!button.hidden) button.click();
    });
    await expect(page.getByText('404 of 404 photos', { exact: true })).toBeVisible();
    expect(new Set(await wallPhotos(page)).size).toBe(404);
  });

  test('filters by category and keeps the choice in the address', async ({ page }) => {
    await page.getByRole('button', { name: /^Retail/ }).click();
    await expect(page.getByText('3 of 3 Retail photos', { exact: true })).toBeVisible();
    await expect(page.locator('[data-gallery-wall] a')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Show more photos' })).toBeHidden();
    await page.reload();
    await expect(page.getByText('3 of 3 Retail photos', { exact: true })).toBeVisible();
  });

  test('viewer leads to the project, and Back returns to the same photos', async ({ page }) => {
    await page.getByRole('button', { name: /^Retail/ }).click();
    await expect(page.getByText('3 of 3 Retail photos', { exact: true })).toBeVisible();
    const before = await wallPhotos(page);
    await page.locator('[data-gallery-wall] a').first().click();
    const viewer = page.getByRole('dialog', { name: 'Photo viewer' });
    await expect(viewer.getByText('1 of 3', { exact: true })).toBeVisible();
    await viewer.getByRole('link', { name: /View this project/ }).click();
    await expect(page).toHaveURL('/projects/warby-parker-venice');
    await page.goBack();
    await expect(page.locator('[data-gallery-wall] a')).toHaveCount(3);
    expect(await wallPhotos(page)).toEqual(before);
  });

  test('downloads only the photos near the screen', async ({ page }) => {
    // Leaves first, so that photos still arriving from the first visit are not counted.
    await page.goto('about:blank');
    let photos = 0;
    // Leaves out /images/site/, which holds the background of the footer.
    page.on('request', (request) => {
      photos += Number(/\/images\/(?!site\/)/.test(request.url()));
    });
    await page.goto('/gallery', { waitUntil: 'networkidle' });
    expect(photos).toBeLessThanOrEqual(10);
  });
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

test('the process animation starts when seen, and can be paused or set to a step', async ({
  page,
}) => {
  await page.goto('/');
  const drawing = page.locator('[data-wall-build]');
  await expect(drawing).toHaveAttribute('data-step', '0');
  await drawing.scrollIntoViewIfNeeded();
  await expect(drawing).toHaveAttribute('data-step', '2', { timeout: 9000 });
  await page.getByRole('button', { name: 'Pause animation' }).click();
  await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible();
  await page.getByRole('button', { name: /Drywall Boards/ }).click();
  await expect(drawing).toHaveAttribute('data-step', '6');
  await page.getByRole('button', { name: 'Play animation' }).click();
  await expect(drawing).toHaveAttribute('data-step', '7');
});

test.describe('client reviews', () => {
  const position = (page: Page) =>
    page
      .locator('[data-reviews-window] li')
      .first()
      .evaluate((card) => card.getBoundingClientRect().x);
  const moves = async (page: Page) => {
    const before = await position(page);
    await page.waitForTimeout(400);
    return Math.abs((await position(page)) - before) > 2;
  };

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-reviews]').scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: 'Pause reviews' })).toBeVisible();
    await page.locator('[data-reviews-controls]').scrollIntoViewIfNeeded();
  });

  test('glide by themselves until paused', async ({ page }) => {
    await expect.poll(() => moves(page)).toBe(true);
    await page.getByRole('button', { name: 'Pause reviews' }).click();
    expect(await moves(page)).toBe(false);
    await page.getByRole('button', { name: 'Play reviews' }).click();
    await expect.poll(() => moves(page)).toBe(true);
  });

  test('pause under the mouse', async ({ page, isMobile }) => {
    test.skip(isMobile, 'needs a mouse');
    await page.locator('[data-reviews-window]').hover();
    expect(await moves(page)).toBe(false);
    await page.mouse.move(5, 5);
    await expect.poll(() => moves(page)).toBe(true);
  });

  test('arrows center one review and stop the gliding', async ({ page }) => {
    await page.getByRole('button', { name: 'Next review' }).click();
    await expect(page.getByRole('button', { name: 'Play reviews' })).toBeVisible();
    await expect.poll(() => moves(page)).toBe(false);
    const offCenter = await page.locator('[data-reviews-window] li').evaluateAll((cards) =>
      Math.min(
        ...cards.map((card) => {
          const { x, width } = card.getBoundingClientRect();
          return Math.abs(x + width / 2 - document.documentElement.clientWidth / 2);
        }),
      ),
    );
    expect(offCenter).toBeLessThan(3);
  });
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

  test('a service on the home page is already selected in the form', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Shaft Wall Systems/ }).click();
    await expect(page.getByLabel('Service needed')).toHaveValue('Shaft Wall Systems');
  });

  test('hands over to the form service when it asks for a reCAPTCHA', async ({ page }) => {
    await page.route(FORM_ENDPOINT, (route) =>
      route.request().isNavigationRequest()
        ? route.fulfill({ contentType: 'text/html', body: 'reCAPTCHA page' })
        : route.fulfill({ status: 403, json: { error: 'reCAPTCHA must be disabled' } }),
    );
    const handover = page.waitForRequest((request) => request.isNavigationRequest());
    await page.getByRole('button', { name: /Send Request/ }).click();
    expect((await handover).postData()).toContain('jane%40example.com');
    await expect(page.getByText('reCAPTCHA page')).toBeVisible();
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
