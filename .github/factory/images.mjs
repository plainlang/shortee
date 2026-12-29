// The image formats that rs-toolkit links as resources of the memento: PNG and JPEG, of at most MAX_IMAGE_BYTES (a
// mockup, a screenshot of the look to match). memento-check.mjs uses these to accept an image as a resource.

import path from 'node:path';

export const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024;

// The format of an image from its first bytes: 'png', 'jpeg', or null.
export function imageType(bytes) {
  const b = Buffer.from(bytes ?? []);
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  return null;
}

// Whether the extension of a file name fits the format of its image.
export function extensionFits(file, type) {
  const ext = path.extname(file).toLowerCase();
  return type === 'png' ? ext === '.png' : type === 'jpeg' ? ext === '.jpg' || ext === '.jpeg' : false;
}
