import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import JSZip from 'jszip';

// PNG stores width and height as big-endian integers at bytes 16 and 20.
const pngSize = (buffer) => [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
const download = async (page, click) => {
  const [file] = await Promise.all([page.waitForEvent('download'), click()]);
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
};

test.beforeEach(async ({ page }) => {
  // Fonts come from Google; the app must work without them.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto('/generator');
});

test('downloads the social post at full size', async ({ page }) => {
  await page.getByRole('button', { name: 'Social Post' }).click();
  const { name, bytes } = await download(page, () => page.getByRole('button', { name: 'Download Image' }).click());
  expect(name).toBe('natural-oak-engineered-hardwood-social.png');
  expect(pngSize(bytes)).toEqual([2160, 2160]);
});

test('exports every saved product in one ZIP', async ({ page }) => {
  await page.getByRole('button', { name: 'Save product' }).click();
  await page.getByLabel('Product Name', { exact: true }).fill('Slate Tile');
  await page.getByRole('button', { name: 'Save as new' }).click();
  const { bytes } = await download(page, () => page.getByRole('button', { name: 'Export every product' }).click());
  const files = Object.values((await JSZip.loadAsync(bytes)).files).filter((file) => !file.dir);
  expect(files.map((file) => file.name).sort()).toEqual(
    ['natural-oak-engineered-hardwood', 'slate-tile'].flatMap((slug) =>
      ['brochure', 'flyer', 'social'].map((type) => `${slug}/${type}.png`),
    ),
  );
});

test('keeps an uploaded photo after a reload', async ({ page }) => {
  await page.getByLabel('Hero Image').setInputFiles('public/swatch.png');
  await expect(page.getByRole('button', { name: 'Remove uploaded hero image' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remove uploaded hero image' })).toBeVisible();
});

test('puts white behind a transparent photo', async ({ page }) => {
  const clear = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=',
    'base64',
  );
  await page.getByLabel('Hero Image').setInputFiles({ name: 'clear.png', mimeType: 'image/png', buffer: clear });
  await expect(page.getByRole('button', { name: 'Remove uploaded hero image' })).toBeVisible();
  const pixel = await page.evaluate(async () => {
    const img = new Image();
    img.src = JSON.parse(localStorage.getItem('fargo-form')).heroImage;
    await img.decode();
    const context = document.createElement('canvas').getContext('2d');
    context.drawImage(img, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data];
  });
  expect(pixel).toEqual([255, 255, 255, 255]);
});

test('prints the flyer on one portrait page and the brochure on one landscape page', async ({ page }) => {
  const box = async () => {
    const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1');
    expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(1);
    return pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map((n) => Math.round(Number(n)));
  };
  expect(await box()).toEqual([612, 792]);
  await page.getByRole('button', { name: 'Full Brochure' }).click();
  expect(await box()).toEqual([792, 612]);
});

test('fits a phone screen without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByLabel('Product Name', { exact: true })).toBeVisible();
});
