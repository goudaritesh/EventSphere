import { test, expect } from '@playwright/test';

test.describe('EventSphere Full-Stack E2E Journeys', () => {
  test('customer logs in with quick-fill, searches, books tickets with QR, and cancels', async ({
    page,
  }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: /fill demo customer/i }).click();
    await page.getByRole('button', { name: /^login$/i }).click();

    await expect(page).toHaveURL(/\/events$/);
    await expect(
      page.getByRole('heading', { name: /upcoming events/i })
    ).toBeVisible();
    await expect(page.getByText('Indie Night E2E Live')).toBeVisible();

    const firstImg = page.getByRole('img', { name: 'Indie Night E2E Live' });
    await expect(firstImg).toHaveAttribute('src', /\.webp$/);

    await page
      .locator('article', { hasText: 'Indie Night E2E Live' })
      .getByRole('link', { name: /^book$/i })
      .click();
    await expect(page).toHaveURL(/\/events\/.+/);

    const qtyInput = page.getByLabel(/number of tickets/i);
    await qtyInput.fill('2');
    await page.getByRole('button', { name: /book tickets/i }).click();

    await expect(page.getByText(/tickets booked successfully/i)).toBeVisible();
    await expect(page.getByAltText(/ticket qr code/i)).toBeVisible();

    await page.getByRole('link', { name: 'My Bookings', exact: true }).click();
    await expect(page).toHaveURL(/\/my-bookings$/);
    await expect(page.getByText('Indie Night E2E Live')).toBeVisible();

    await page.getByRole('button', { name: /cancel booking/i }).first().click();
    await expect(page.getByText(/cancelled/i).first()).toBeVisible();
  });

  test('admin logs in, views live BI overview, and replenishes seats with persistence', async ({
    page,
  }) => {
    await page.goto('/login');

    await page.getByLabel(/email/i).fill('admin@eventsphere.demo');
    await page.getByLabel(/password/i).fill('DemoAdmin@123');
    await page.getByRole('button', { name: /^login$/i }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(
      page.getByRole('heading', { name: /dashboard overview/i })
    ).toBeVisible();

    await page.getByRole('link', { name: /event management/i }).click();
    await expect(page).toHaveURL(/\/admin\/events$/);
    await expect(
      page.getByRole('cell', { name: 'Indie Night E2E Live' })
    ).toBeVisible();

    const row = page.locator('tr', { hasText: 'Indie Night E2E Live' });
    await row.getByLabel('Seats to add for E2E1001').fill('10');
    await row.getByRole('button', { name: /add seats/i }).click();

    await expect(row).toContainText('30');
    await page.reload();
    await expect(
      page.locator('tr', { hasText: 'Indie Night E2E Live' })
    ).toContainText('30');
  });

  test('serves interactive Swagger / OpenAPI docs from the live backend', async ({
    request,
  }) => {
    const specRes = await request.get('http://127.0.0.1:5005/api/docs.json');
    expect(specRes.status()).toBe(200);
    const spec = await specRes.json();
    expect(spec.openapi).toMatch(/^3\./);
    expect(spec.paths['/api/events']).toBeDefined();

    const uiRes = await request.get('http://127.0.0.1:5005/api/docs');
    expect(uiRes.status()).toBe(200);
    expect(await uiRes.text()).toContain('SwaggerUIBundle');
  });
});
