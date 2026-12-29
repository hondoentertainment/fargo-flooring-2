const MAX_EDGE = 1200;

/**
 * Turn an uploaded photo into a data URL small enough to keep in browser storage,
 * so it is still there after a reload. PNG is kept for logos to preserve transparency.
 */
export async function fileToDataUrl(file, { keepAlpha = false } = {}) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const limit = keepAlpha ? 500 : MAX_EDGE;
    // An SVG without a size reports 0; fall back to the limit.
    const width = img.naturalWidth || limit;
    const height = img.naturalHeight || limit;
    const scale = Math.min(1, limit / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    if (!keepAlpha) {
      // JPEG has no transparency and would turn clear areas black. The sheets are white.
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    return keepAlpha ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    throw new Error('That image could not be read. Try a JPG or PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
