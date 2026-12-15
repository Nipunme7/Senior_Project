import { toJpeg } from "html-to-image";

/**
 * Capture a JPEG data-URL of the rendered site preview for visual QA.
 * Scales down large canvases so the Gemini payload stays under ~1.5MB.
 */
export async function captureSiteSnapshot(
  element: HTMLElement,
): Promise<string> {
  const dataUrl = await toJpeg(element, {
    quality: 0.72,
    pixelRatio: 1,
    cacheBust: true,
    backgroundColor: element.style.backgroundColor || "#111111",
  });

  // If still huge, resample via canvas.
  if (dataUrl.length < 1_800_000) {
    return dataUrl;
  }

  return downsampleDataUrl(dataUrl, 0.55);
}

/** JPEG of one section inside the same-origin studio preview iframe. */
export async function capturePreviewSection(
  iframe: HTMLIFrameElement | null | undefined,
  sectionId: string,
): Promise<string | null> {
  const doc = iframe?.contentDocument;
  if (!doc) return null;
  const el =
    (doc.getElementById(sectionId) as HTMLElement | null) ??
    doc.body;
  if (!el) return null;
  try {
    return await captureSiteSnapshot(el);
  } catch {
    return null;
  }
}

async function downsampleDataUrl(dataUrl: string, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const maxWidth = 1280;
      const scale = Math.min(1, maxWidth / image.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    image.onerror = () => reject(new Error("Failed to downsample snapshot."));
    image.src = dataUrl;
  });
}
