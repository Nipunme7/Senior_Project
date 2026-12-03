/**
 * Load a remote image URL and return a compressed JPEG data URL for Gemini.
 * Caps edge length so multimodal payloads stay small.
 */
export async function imageUrlToCompressedDataUrl(
  url: string,
  maxEdge = 768,
  quality = 0.72,
): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) return null;

    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return null;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    return null;
  }
}

/** Compress a local File/Blob (screenshot upload) for Gemini multimodal calls. */
export async function fileToCompressedDataUrl(
  file: Blob,
  maxEdge = 1280,
  quality = 0.72,
): Promise<string | null> {
  try {
    if (!file.type.startsWith("image/") && file.type !== "") {
      return null;
    }
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return null;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    let q = quality;
    let dataUrl = canvas.toDataURL("image/jpeg", q);
    // Stay under backend ~1.2MB raw decode budget (~900KB data URL body is safe).
    const maxChars = 900_000;
    while (dataUrl.length > maxChars && q > 0.4) {
      q -= 0.08;
      dataUrl = canvas.toDataURL("image/jpeg", q);
    }
    return dataUrl;
  } catch {
    return null;
  }
}

/** Compress up to `limit` image URLs for color recommendation. */
export async function compressImageUrlsForAi(
  urls: string[],
  limit = 4,
): Promise<string[]> {
  const out: string[] = [];
  for (const url of urls.slice(0, limit)) {
    const dataUrl = await imageUrlToCompressedDataUrl(url);
    if (dataUrl) out.push(dataUrl);
  }
  return out;
}
