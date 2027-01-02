// The customer link. The product travels inside the link itself, after the "#",
// so nothing is uploaded and there is no account or database behind it.
import qrcode from 'qrcode-generator';
import { LIMITS } from './product';

// Order matters: printed codes hold values by position. Only ever add to the end, and
// sparingly: every character makes the printed code denser and harder to scan.
const FIELDS = ['productName', 'price', 'coverage', 'partnerName', 'partnerContact', 'dimensions', 'warranty'];
const VERSION = '1';

const toBase64Url = (text) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (code) =>
  new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function encodeProduct(product) {
  return VERSION + toBase64Url(JSON.stringify(FIELDS.map((field) => product[field].trim())));
}

/** The product in a link's fragment, or null when it is damaged or not ours. */
export function decodeProduct(hash) {
  const code = String(hash).replace(/^#/, '');
  if (!code.startsWith(VERSION)) return null;
  try {
    const values = JSON.parse(fromBase64Url(code.slice(1)));
    if (!Array.isArray(values) || !values.every((value) => typeof value === 'string') || !values[0]) return null;
    return Object.fromEntries(FIELDS.map((field, i) => [field, (values[i] ?? '').slice(0, LIMITS[field])]));
  } catch {
    return null;
  }
}

/** Set VITE_SITE_URL when sheets are made on a different address from the one customers use. */
const siteUrl = () => (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
export const customerLink = (product) => `${siteUrl()}/floor#${encodeProduct(product)}`;

/** A QR code as an SVG image address. */
export function qrImage(text) {
  const code = qrcode(0, 'L');
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  const quiet = 4;
  let path = '';
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) if (code.isDark(y, x)) path += `M${x + quiet} ${y + quiet}h1v1h-1z`;
  }
  const side = size + quiet * 2;
  // A width and height are needed for the exporter to draw it.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${side * 8}" height="${side * 8}" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path d="${path}"/></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/** Addresses the page can link to, read out of the free-text contact line. */
export function contactLinks(contact) {
  const email = /[^\s|,;<>]+@[^\s|,;<>]+\.[a-z]{2,}/i.exec(contact)?.[0] ?? '';
  const phone = /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.exec(contact)?.[0] ?? '';
  return { email, phone: phone.replace(/[^\d+]/g, '') };
}
