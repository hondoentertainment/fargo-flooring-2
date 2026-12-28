import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_DATA } from './product';
import {
  DRAFT_KEY, LIBRARY_KEY, loadDraft, loadLibrary, mergeLibrary, parseLibrary, saveDraft, serializeLibrary,
} from './storage';

afterEach(() => vi.restoreAllMocks());
const entry = (id, productName) => ({ id, product: { ...DEFAULT_DATA, productName } });

describe('draft', () => {
  it('survives a reload, images included', () => {
    const draft = { ...DEFAULT_DATA, price: '$1', heroImage: 'data:image/png;base64,AA' };
    expect(saveDraft(draft)).toBe(true);
    expect(loadDraft()).toEqual(draft);
  });
  it('ignores corrupt storage', () => {
    localStorage.setItem(DRAFT_KEY, '{oops');
    localStorage.setItem(LIBRARY_KEY, '{"not":"a list"}');
    expect(loadDraft()).toEqual(DEFAULT_DATA);
    expect(loadLibrary()).toEqual([]);
  });
  it('reports a full or blocked store', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(saveDraft(DEFAULT_DATA)).toBe(false);
  });
});

describe('backup', () => {
  it('round-trips', () => {
    const library = [entry('a', 'Oak'), entry('b', 'Ash')];
    expect(parseLibrary(serializeLibrary(library))).toEqual(library);
  });
  it.each(['nope', '[]', '{"app":"other","products":[]}'])('rejects %s', (text) => {
    expect(() => parseLibrary(text)).toThrow('not a product backup');
  });
  it('replaces by id and adds the rest', () => {
    const merged = mergeLibrary([entry('a', 'Old')], [entry('a', 'New'), entry('b', 'Ash')]);
    expect(merged.map((e) => e.product.productName)).toEqual(['New', 'Ash']);
  });
});
