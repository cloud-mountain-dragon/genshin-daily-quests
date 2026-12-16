import { PhotoCard } from '../types';
import { buildPlaceholderSvgDataUrl } from './placeholders';

/**
 * 手机相册图片压缩工具（默认最长边 1600px，质量 0.88）
 */
export async function processUploadedImage(
  file: File,
  compress: boolean
): Promise<{ blob: Blob; mimeType: string }> {
  if (!compress) {
    return {
      blob: file,
      mimeType: file.type || 'image/jpeg',
    };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const MAX_EDGE = 1600;
        let { width, height } = img;

        if (width > MAX_EDGE || height > MAX_EDGE) {
          if (width >= height) {
            height = Math.round((height * MAX_EDGE) / width);
            width = MAX_EDGE;
          } else {
            width = Math.round((width * MAX_EDGE) / height);
            height = MAX_EDGE;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Prefer webp if supported, fallback to jpeg
        const tryMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
        canvas.toBlob(
          (resultBlob) => {
            URL.revokeObjectURL(objectUrl);
            if (!resultBlob || resultBlob.size >= file.size) {
              // Keep original if compression did not reduce size
              resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
            } else {
              resolve({ blob: resultBlob, mimeType: resultBlob.type || tryMime });
            }
          },
          tryMime,
          0.88
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
    };

    img.src = objectUrl;
  });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function downloadCardImage(card: PhotoCard): void {
  const safeName = `${card.characterName}-${card.title}`.replace(/[\\/:*?"<>|]/g, '_');

  if (card.imageBlob) {
    const ext = card.mimeType?.includes('png')
      ? 'png'
      : card.mimeType?.includes('webp')
        ? 'webp'
        : 'jpg';
    const url = URL.createObjectURL(card.imageBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }

  // Fallback for built-in SVG placeholder card
  const svgDataUrl = buildPlaceholderSvgDataUrl(card);
  const a = document.createElement('a');
  a.href = svgDataUrl;
  a.download = `${safeName}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
