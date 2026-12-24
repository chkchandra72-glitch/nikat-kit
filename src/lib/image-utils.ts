"use client";

/**
 * Kompresi gambar di browser <= 500 KB sekaligus menghapus metadata EXIF (lokasi, kamera)
 * dengan menggambar ulang ke elemen canvas (PRD F17, Bagian 6.5).
 */
export async function compressImageAndStripExif(
  file: File,
  maxBytes = 500 * 1024
): Promise<{ blob: Blob; sizeKb: number; mimeType: string }> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Format tidak didukung. Gunakan JPG, PNG, atau WebP.");
  }

  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung pemrosesan gambar.");
  }

  let width = bitmap.width;
  let height = bitmap.height;
  const maxDim = 1600;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  canvas.width = width;
  canvas.height = height;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const encode = (quality: number): Promise<Blob> =>
    new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Gagal mengompres gambar."))),
        "image/jpeg",
        quality
      );
    });

  let quality = 0.86;
  let blob = await encode(quality);

  while (blob.size > maxBytes && quality > 0.35) {
    quality -= 0.12;
    blob = await encode(quality);
  }

  // Jika masih di atas 500 KB, perkecil dimensi secara bertahap
  let scale = 0.78;
  while (blob.size > maxBytes && width > 480) {
    const nextW = Math.round(width * scale);
    const nextH = Math.round(height * scale);
    const tmpCanvas = document.createElement("canvas");
    tmpCanvas.width = nextW;
    tmpCanvas.height = nextH;
    const tmpCtx = tmpCanvas.getContext("2d");
    if (!tmpCtx) break;
    tmpCtx.drawImage(canvas, 0, 0, nextW, nextH);
    canvas.width = nextW;
    canvas.height = nextH;
    ctx.drawImage(tmpCanvas, 0, 0);
    width = nextW;
    height = nextH;
    blob = await encode(0.72);
    scale *= 0.85;
  }

  if (blob.size > maxBytes) {
    throw new Error("Gambar tetap melebihi 500 KB setelah kompresi. Pilih gambar yang lebih kecil.");
  }

  return {
    blob,
    sizeKb: Math.max(1, Math.round(blob.size / 1024)),
    mimeType: "image/jpeg",
  };
}
