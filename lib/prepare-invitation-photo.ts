const maxPhotoEdge = 1600;
const photoTargetBytes = 350_000;

// Keep the uploaded file whenever the browser cannot produce a smaller compatible image.
export async function prepareInvitationPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, maxPhotoEdge / Math.max(image.naturalWidth, image.naturalHeight));
    if (scale === 1 && file.size <= photoTargetBytes) return file;

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return file;

    const mime = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    let best: Blob = file;
    const encodings = [
      [scale, 0.82],
      [scale, 0.66],
      [scale * 0.72, 0.72],
      [scale * 0.54, 0.7]
    ] as const;
    for (const [ratio, quality] of encodings) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const encoded = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));

      // Browsers without WebP encoding may return PNG. Both formats preserve alpha.
      if (encoded?.size && encoded.size < best.size) best = encoded;
      if (best.size <= photoTargetBytes) break;
    }
    return best;
  } finally {
    URL.revokeObjectURL(url);
  }
}
