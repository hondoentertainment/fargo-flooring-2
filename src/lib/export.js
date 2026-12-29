// html2canvas and JSZip are loaded on first export so the editor opens faster.

export async function renderNode(node, type) {
  const { default: html2canvas } = await import('html2canvas');
  await document.fonts?.ready;
  const canvas = await html2canvas(node, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: type === 'social' ? '#0d1117' : '#ffffff',
  });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Empty image'))), 'image/png');
  });
}

export async function zipFiles(files) {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  files.forEach(({ name, blob }) => zip.file(name, blob));
  return zip.generateAsync({ type: 'blob' });
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
