// Shrinks a phone photo (often 3–8 MB) to roughly 100–300 KB in the browser
// before upload, so the free 1 GB of storage lasts for thousands of photos
// and pages load fast on mobile data.
const MAX_SIDE = 1280;
const MAX_BYTES = 350 * 1024;

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function shrink(file: File, maxSide: number, maxBytes: number): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a photo (JPG or PNG).");
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));

  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // transparent PNGs -> white background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const quality = 0.75 - attempt * 0.08;
    let blob = await toBlob(canvas, "image/webp", quality);
    // Some older browsers can't make WebP and silently return PNG: use JPEG then.
    if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", quality);
    if (blob && blob.size <= maxBytes) return blob;
    scale *= 0.8;
  }
  throw new Error("This photo is too large. Please try another one.");
}

/** The full photo shown on a profile or item page. */
export function compressImage(file: File): Promise<Blob> {
  return shrink(file, MAX_SIDE, MAX_BYTES);
}

/**
 * A small copy (about 20–40 KB) for cards in lists, so scrolling the shop
 * or the fundi list costs a fraction of the data. Stored next to the full
 * photo with "-thumb" added to the name (see thumbPath).
 */
export function makeThumbnail(file: File): Promise<Blob> {
  return shrink(file, 480, 45 * 1024);
}
