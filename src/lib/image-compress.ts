"use client";

export async function compressImageForUpload(
  file: File,
  maxDimension = 1600,
  quality = 0.84
): Promise<File> {
  if (!file.type.startsWith("image/")) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not decode image"));
      image.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    const { naturalWidth, naturalHeight } = img;
    if (!naturalWidth || !naturalHeight) return file;

    const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
    const targetW = Math.max(1, Math.round(naturalWidth * scale));
    const targetH = Math.max(1, Math.round(naturalHeight * scale));

    // Skip re-encoding if already small JPEG
    if (scale === 1 && file.type === "image/jpeg" && file.size <= 900 * 1024) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "vine-photo";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}
