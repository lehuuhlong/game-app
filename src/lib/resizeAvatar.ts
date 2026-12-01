/**
 * Client-side avatar preparation: center-crop to a square and scale to AVATAR_PX, then
 * encode as WebP (JPEG where WebP encoding is unsupported). A phone photo of several MB
 * becomes a ~10–30 KB data URL, well under the server's MAX_AVATAR_CHARS.
 */

const AVATAR_PX = 256;
const QUALITY = 0.86;
/** Refuse absurd inputs before decoding them. */
const MAX_INPUT_BYTES = 15_000_000;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This file could not be read as an image'));
    };
    img.src = url;
  });
}

export async function resizeAvatar(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file');
  if (file.size > MAX_INPUT_BYTES) throw new Error('Image must be under 15 MB');

  const img = await loadImage(file);
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  if (!side) throw new Error('This file could not be read as an image');

  const size = Math.min(AVATAR_PX, side);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is not available in this browser');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    (img.naturalWidth - side) / 2,
    (img.naturalHeight - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size
  );

  const webp = canvas.toDataURL('image/webp', QUALITY);
  // Browsers that cannot encode WebP silently return PNG; JPEG is smaller then.
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', QUALITY);
}
