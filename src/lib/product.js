// Everything about a product sheet that does not need the DOM.
import { boxCoverage, pricePerSqFt } from './quote';

export const LIMITS = {
  productName: 40,
  price: 20,
  dimensions: 30,
  warranty: 40,
  finish: 40,
  core: 40,
  coverage: 16,
  description: 150,
  badge: 24,
  partnerName: 40,
  partnerContact: 50,
};

export const DEFAULT_IMAGES = {
  heroImage: '/interior.png',
  swatchImage: '/swatch.png',
  partnerLogo: null,
};

export const DEFAULT_DATA = {
  productName: 'Natural Oak Engineered Hardwood',
  price: '$4.99 / sq ft',
  dimensions: '7.5" x 72" Planks',
  warranty: '50-Year Residential Warranty',
  finish: 'Premium Aluminum Oxide',
  core: '',
  coverage: '',
  description:
    'A beautiful, durable, and water-resistant flooring option perfect for active homes. Ideal for showcasing open floor plans.',
  badge: '',
  partnerName: 'Fargo Flooring Professionals',
  partnerContact: 'sales@fargoflooring.com | (555) 123-4567',
  showCode: true,
  ...DEFAULT_IMAGES,
};

const TEXT_FIELDS = Object.keys(LIMITS);
const isImage = (value) =>
  typeof value === 'string' && (/^data:image\/[\w.+-]+(;[\w=.-]+)*,[\w+/=%.~-]*$/.test(value) || /^\/[\w.-]+$/.test(value));

// Fields added after people had saved products. Older ones stay blank instead of taking the sample claim.
const ADDED_LATER = ['finish', 'core', 'coverage', 'badge'];

/** Build a complete, safe product from anything read out of storage or a backup file. */
export function normalizeProduct(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const product = { ...DEFAULT_DATA };
  if (TEXT_FIELDS.some((field) => typeof source[field] === 'string')) {
    for (const field of ADDED_LATER) product[field] = '';
    // A printed code is new on their sheets too, so it waits to be switched on.
    product.showCode = source.showCode === true;
  }
  for (const field of TEXT_FIELDS) {
    if (typeof source[field] === 'string') product[field] = source[field].slice(0, LIMITS[field]);
  }
  for (const field of Object.keys(DEFAULT_IMAGES)) {
    if (isImage(source[field])) product[field] = source[field];
  }
  return product;
}

/** Spec rows for the printed sheets. Empty fields are left off, never filled in. */
export function specRows(product) {
  return [
    ['Dimensions', product.dimensions],
    ['Warranty', product.warranty],
    ['Finish', product.finish],
    ['Core', product.core],
    ['Box covers', product.coverage && (boxCoverage(product.coverage) ? `${boxCoverage(product.coverage)} sq ft` : product.coverage)],
  ].filter(([, value]) => value && value.trim());
}

/** Things worth fixing before a sheet goes to a customer. */
export function findIssues(product) {
  const issues = [];
  if (!product.productName.trim()) issues.push('Product name is empty.');
  if (!product.price.trim()) issues.push('Price is empty.');
  if (product.showCode && product.price.trim() && !pricePerSqFt(product.price))
    issues.push('Write the price like "$4.99 / sq ft" so the QR code page can work out a total.');
  if (product.showCode && product.coverage.trim() && !boxCoverage(product.coverage))
    issues.push('Write the box coverage as a number of square feet, such as 23.5.');
  if (!product.partnerContact.trim()) issues.push('Contact info is empty.');
  else if (product.partnerContact === DEFAULT_DATA.partnerContact)
    issues.push('Contact info is still the sample email and phone number.');
  if (product.heroImage === DEFAULT_IMAGES.heroImage) issues.push('Hero image is still the sample photo.');
  return issues;
}

export function slugify(name) {
  return (
    name
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, '-')
      .toLowerCase() || 'product'
  );
}

/** File names stay unique when two products share a name. */
export function uniqueSlugs(products) {
  const used = new Set();
  return products.map(({ productName }) => {
    const base = slugify(productName);
    let slug = base;
    for (let n = 2; used.has(slug); n += 1) slug = `${base}-${n}`;
    used.add(slug);
    return slug;
  });
}
