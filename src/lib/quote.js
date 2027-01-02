// Turns room sizes into boxes and a price. No DOM, no storage.

const round2 = (n) => Math.round(n * 100) / 100;

/** Feet from "12", "12.5", `12' 6"`, "12 ft 6 in" or "12 6". Null when it is not a length. */
export function parseFeet(text) {
  const match = /^(\d+(?:\.\d+)?)\s*(?:'|’|ft\.?|feet)?\s*(?:(\d+(?:\.\d+)?)\s*(?:"|”|in\.?|inches)?)?$/i.exec(String(text ?? '').trim());
  if (!match) return null;
  const inches = Number(match[2] ?? 0);
  if (inches >= 12) return null;
  const feet = Number(match[1]) + inches / 12;
  return feet > 0 && feet <= 1000 ? feet : null;
}

/** Dollars per square foot, or null when the price is written any other way. */
export function pricePerSqFt(price) {
  const match = /^\s*\$?\s*(\d{1,4}(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:\/|per)\s*(?:sq\.?\s*ft\.?|sqft|square foot|sf|ft²)\s*$/i.exec(price ?? '');
  return match ? Number(match[1].replaceAll(',', '')) : null;
}

/** Square feet in one box, from text such as "23.5" or "23.5 sq ft". */
export function boxCoverage(text) {
  const match = /^\s*(\d{1,3}(?:\.\d+)?)\s*(?:sq\.?\s*ft\.?|sqft|sf)?\s*$/i.exec(text ?? '');
  const value = match ? Number(match[1]) : 0;
  return value > 0 ? value : null;
}

/**
 * `rooms` hold text as typed. Rooms that cannot be read are left out and counted.
 * Whole boxes are priced in full, because that is how flooring is sold.
 */
export function quote({ rooms, wastePct, price, coverage }) {
  const areas = rooms.map(({ length, width }) => {
    const [l, w] = [parseFeet(length), parseFeet(width)];
    return l && w ? l * w : null;
  });
  const area = areas.reduce((sum, a) => sum + (a ?? 0), 0);
  const needed = area * (1 + wastePct / 100);
  const perBox = boxCoverage(coverage);
  const boxes = perBox && area ? Math.ceil(round2(needed / perBox)) : null;
  const billed = boxes ? boxes * perBox : needed;
  const rate = pricePerSqFt(price);
  return {
    areas,
    area: round2(area),
    needed: round2(needed),
    boxes,
    billed: round2(billed),
    cost: rate && area ? round2(billed * rate) : null,
    unread: rooms.filter((room, i) => areas[i] === null && (room.length || room.width)).length,
  };
}
