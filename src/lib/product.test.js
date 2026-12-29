import { describe, expect, it } from 'vitest';
import { DEFAULT_DATA, findIssues, LIMITS, normalizeProduct, slugify, specRows, uniqueSlugs } from './product';

describe('normalizeProduct', () => {
  it('falls back to defaults for missing or broken input', () => {
    expect(normalizeProduct(null)).toEqual(DEFAULT_DATA);
    expect(normalizeProduct({ price: 5 }).price).toBe(DEFAULT_DATA.price);
  });
  it('does not add the sample finish to a product saved before that field existed', () => {
    expect(normalizeProduct({ productName: 'Slate' })).toMatchObject({ finish: '', core: '', badge: '' });
  });
  it('refuses an image value that could break out of its CSS address', () => {
    const heroImage = 'data:image/png;base64,AA"), url("https://example.com/x';
    expect(normalizeProduct({ heroImage }).heroImage).toBe(DEFAULT_DATA.heroImage);
  });
  it('keeps a field the user cleared on purpose', () => {
    expect(normalizeProduct({ warranty: '' }).warranty).toBe('');
  });
  it('trims over-long text to the field limit', () => {
    expect(normalizeProduct({ price: 'x'.repeat(99) }).price).toHaveLength(LIMITS.price);
  });
  it('only accepts embedded or bundled images', () => {
    const product = normalizeProduct({ heroImage: 'https://example.com/x.png', partnerLogo: 'data:image/png;base64,AA' });
    expect(product.heroImage).toBe(DEFAULT_DATA.heroImage);
    expect(product.partnerLogo).toBe('data:image/png;base64,AA');
  });
});

it('leaves blank specifications off the sheet', () => {
  const rows = specRows({ dimensions: '7 in', warranty: ' ', finish: '', core: 'SPC' });
  expect(rows).toEqual([['Dimensions', '7 in'], ['Core', 'SPC']]);
});

describe('findIssues', () => {
  it('flags the sample contact and photo', () => {
    expect(findIssues(DEFAULT_DATA)).toHaveLength(2);
  });
  it('passes a finished sheet', () => {
    expect(findIssues({ ...DEFAULT_DATA, partnerContact: 'me', heroImage: 'data:image/png;base64,AA' })).toEqual([]);
  });
});

it('makes safe, unique file names', () => {
  expect(slugify('  Oak & Ash: 7.5" ')).toBe('oak-ash-75');
  expect(slugify('***')).toBe('product');
  const names = ['Oak', 'oak', 'Oak'].map((productName) => ({ productName }));
  expect(uniqueSlugs(names)).toEqual(['oak', 'oak-2', 'oak-3']);
});
