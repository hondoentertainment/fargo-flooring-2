import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';

test.beforeEach(({ page }) => page.route((url) => url.hostname !== 'localhost', (route) => route.abort()));

for (const type of ['Marketing Flyer', 'Full Brochure']) {
  test(`the code on a downloaded ${type} opens the calculator for that product`, async ({ page }) => {
    await page.goto('/generator');
    // Fill every field to its limit: the longest text makes the densest code.
    for (const label of ['Product Name', 'Dimensions', 'Warranty', 'Finish', 'Core', 'Partner / Location Name']) {
      const field = page.getByLabel(label, { exact: true });
      await field.fill(`${label} `.padEnd(Number(await field.getAttribute('maxlength')), 'W'));
    }
    await page.getByLabel('Square feet per box').fill('20');
    await page.getByRole('button', { name: type }).click();
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download Image' }).click()]);
    const png = PNG.sync.read(await readFile(await file.path()));
    const code = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    expect(code?.data).toMatch(/^http:\/\/localhost:4173\/floor#1/);
    await page.goto(code.data);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Product Name');
    await page.getByLabel('Length (ft)').fill(`12' 6"`);
    await page.getByLabel('Width (ft)').fill('10');
    await expect(page.locator('.floor-result')).toContainText('7 boxes');
    await expect(page.locator('.floor-total')).toHaveText('$698.60');
  });
}

test('several rooms on a phone, sent to the shop', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/generator');
  await page.goto(await page.getByRole('link', { name: 'See the customer page' }).getAttribute('href'));
  await page.getByLabel('Length (ft)').fill('10');
  await page.getByLabel('Width (ft)').fill('10');
  await page.getByRole('button', { name: 'Add a room' }).click();
  await page.getByLabel('Length (ft)').nth(1).fill('5');
  await expect(page.getByText('Finish the length and width')).toBeVisible();
  await page.getByLabel('Width (ft)').nth(1).fill('4');
  await expect(page.locator('.floor-total')).toHaveText('$658.68');
  const href = decodeURIComponent(await page.getByRole('link', { name: 'Send to the shop' }).getAttribute('href'));
  expect(href).toContain('Room 2: 5 x 4 ft, 20 sq ft');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a damaged link explains itself', async ({ page }) => {
  await page.goto('/floor#1broken');
  await expect(page.getByRole('heading', { name: 'This link is incomplete' })).toBeVisible();
});

test('headings on the customer page stand out from the background', async ({ page }) => {
  await page.goto('/generator');
  await page.goto(await page.getByRole('link', { name: 'See the customer page' }).getAttribute('href'));
  for (const level of [1, 2]) await expect(page.getByRole('heading', { level }).first()).toHaveCSS('color', 'rgb(29, 26, 22)');
});
