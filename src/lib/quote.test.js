import { describe, expect, it } from 'vitest';
import { DEFAULT_DATA, LIMITS } from './product';
import { boxCoverage, parseFeet, pricePerSqFt, quote } from './quote';
import { contactLinks, decodeProduct, encodeProduct } from './share';

it.each([['12', 12], ['12.5', 12.5], [`12' 6"`, 12.5], ['12 ft 6 in', 12.5], ['12 6', 12.5], ['', null], ['0', null], [`12' 13"`, null], ['wide', null]])(
  'reads the length %s', (text, feet) => expect(parseFeet(text)).toBe(feet),
);
it.each([['$4.99 / sq ft', 4.99], ['5 per square foot', 5], ['$1,200/sqft', 1200], ['$99 / box', null], ['From $4', null], ['', null]])(
  'reads the price %s', (text, rate) => expect(pricePerSqFt(text)).toBe(rate),
);
it('reads box coverage', () => {
  expect(boxCoverage('23.5 sq ft')).toBe(23.5);
  expect(boxCoverage('a lot')).toBeNull();
});

describe('quote', () => {
  const base = { rooms: [{ length: '10', width: '10' }], wastePct: 10, price: '$5 / sq ft', coverage: '20' };
  it('rounds up to whole boxes and prices them in full', () => {
    expect(quote(base)).toMatchObject({ area: 100, needed: 110, boxes: 6, billed: 120, cost: 600 });
  });
  it('does not add a box for an exact fit', () => {
    expect(quote({ ...base, coverage: '22' }).boxes).toBe(5);
  });
  it('prices by area when the box size is unknown, and not at all without a rate', () => {
    expect(quote({ ...base, coverage: '' })).toMatchObject({ boxes: null, cost: 550 });
    expect(quote({ ...base, price: 'Call us' }).cost).toBeNull();
  });
  it('leaves out and counts a half-typed room', () => {
    expect(quote({ ...base, rooms: [...base.rooms, { length: '9', width: '' }, { length: '', width: '' }] })).toMatchObject({ area: 100, unread: 1 });
  });
});

describe('customer link', () => {
  it('round-trips, accents included, and leaves out images', () => {
    const product = { ...DEFAULT_DATA, productName: 'Chêne “Été” 7"', coverage: '23.5', heroImage: 'data:image/png;base64,AA' };
    expect(decodeProduct(`#${encodeProduct(product)}`)).toMatchObject({ productName: product.productName, coverage: '23.5' });
    expect(encodeProduct(product).length).toBeLessThan(330);
  });
  it.each(['', '#1', '#1abc', '#9xyz', `#1${btoa('["",""]')}`, `#1${btoa('{"a":1}')}`])('rejects %s', (hash) => {
    expect(decodeProduct(hash)).toBeNull();
  });
  it('cuts over-long values', () => {
    expect(decodeProduct(`#1${btoa(JSON.stringify(['x'.repeat(500)]))}`).productName).toHaveLength(LIMITS.productName);
  });
  it('finds the email and phone in the contact line', () => {
    expect(contactLinks('a@b.com | (555) 123-4567')).toEqual({ email: 'a@b.com', phone: '5551234567' });
    expect(contactLinks('Ask at the desk')).toEqual({ email: '', phone: '' });
  });
});
