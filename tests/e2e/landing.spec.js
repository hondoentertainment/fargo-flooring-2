import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // The page must work without its remote fonts and photos.
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort());
  await page.goto('/');
});

test('has its title and leads to the flyer maker', async ({ page }) => {
  await expect(page).toHaveTitle(/Fargo Flooring/);
  await page.getByRole('link', { name: 'Make a Flyer' }).first().click();
  await expect(page.getByRole('heading', { name: 'Edit Details' })).toBeVisible();
});

test('hides the estimate form and sign-in until they are configured', async ({ page }) => {
  await expect(page.getByRole('button', { name: /estimate/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Log In' })).toHaveCount(0);
});

test('opens the menu on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('link', { name: 'Services' })).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('link', { name: 'Services' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
