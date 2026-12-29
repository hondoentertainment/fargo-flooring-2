import { normalizeProduct } from './product';

export const DRAFT_KEY = 'fargo-form';
export const LIBRARY_KEY = 'fargo-library';

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

/** Returns false when the browser refuses the write (private mode, or storage is full). */
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const loadDraft = () => normalizeProduct(read(DRAFT_KEY));
export const saveDraft = (product) => write(DRAFT_KEY, product);

const normalizeEntry = (entry) => ({
  id: typeof entry?.id === 'string' && entry.id ? entry.id : crypto.randomUUID(),
  product: normalizeProduct(entry?.product),
});

export function loadLibrary() {
  const saved = read(LIBRARY_KEY);
  return Array.isArray(saved) ? saved.map(normalizeEntry) : [];
}

/** Call `onChange` when another tab changes the saved products. Returns the cleanup. */
export function watchLibrary(onChange) {
  const listener = ({ key }) => {
    if (key === LIBRARY_KEY || key === null) onChange();
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

export const saveLibrary = (entries) => write(LIBRARY_KEY, entries);

export const serializeLibrary = (entries) =>
  JSON.stringify({ app: 'fargo-flooring', version: 1, products: entries }, null, 2);

/** Parse a backup file. Throws a readable error when it is not one of ours. */
export function parseLibrary(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not a product backup.');
  }
  if (data?.app !== 'fargo-flooring' || !Array.isArray(data.products)) {
    throw new Error('That file is not a product backup.');
  }
  return data.products.map(normalizeEntry);
}

/** Backup entries replace products with the same id; the rest are added. */
export function mergeLibrary(current, incoming) {
  const merged = new Map(current.map((entry) => [entry.id, entry]));
  incoming.forEach((entry) => merged.set(entry.id, entry));
  return [...merged.values()];
}
