import { useCallback, useState } from 'react';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif']);
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_DIMENSION = 1600;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

async function optimizeImage(file: File | Blob): Promise<string> {
  const mime = file.type.toLowerCase();
  if (mime && !ALLOWED_TYPES.has(mime)) {
    throw new Error('Please upload a PNG, JPG, WebP, or GIF image.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Image must be smaller than 10 MB.');
  }

  const rawDataUrl = await readAsDataUrl(file);
  if (typeof window === 'undefined' || mime === 'image/gif') {
    return rawDataUrl;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image file'));
      el.src = rawDataUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width || 1, img.height || 1));
    if (scale === 1 && rawDataUrl.length < 350_000) {
      return rawDataUrl;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Preserve alpha transparency for PNG and WebP (e.g. cutout trophy photos)
    const preserveAlpha = mime === 'image/png' || mime === 'image/webp';
    const outMime = preserveAlpha ? 'image/webp' : 'image/jpeg';
    const compressed = canvas.toDataURL(outMime, preserveAlpha ? 0.9 : 0.84);
    return compressed.startsWith('data:image/') && compressed.length < rawDataUrl.length
      ? compressed
      : rawDataUrl;
  } catch {
    return rawDataUrl;
  }
}

/**
 * Local browser image upload hook that validates and optimizes images into compact data URLs
 * suitable for storing directly in Turso.
 */
export function useUpload() {
  const [isUploading, setIsUploading] = useState(false);

  const upload = useCallback(async (file: File | Blob) => {
    setIsUploading(true);
    try {
      const url = await optimizeImage(file);
      return { url };
    } finally {
      setIsUploading(false);
    }
  }, []);

  return { upload, isUploading };
}
