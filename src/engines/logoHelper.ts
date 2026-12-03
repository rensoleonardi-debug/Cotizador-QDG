export function isValidLogoFile(file: { type?: string; name?: string }): boolean {
  const mime = (file.type ?? '').toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg' || mime === 'image/png') {
    return true;
  }
  const name = (file.name ?? '').toLowerCase();
  return name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png');
}

export function detectPdfImageFormat(dataUrl: string): 'JPEG' | 'PNG' {
  const lower = dataUrl.slice(0, 40).toLowerCase();
  if (lower.includes('image/jpeg') || lower.includes('image/jpg')) {
    return 'JPEG';
  }
  return 'PNG';
}

export async function readLogoImageFile(file: File): Promise<string> {
  if (!isValidLogoFile(file)) {
    throw new Error('Formato no válido. Seleccioná una imagen en formato JPG o PNG.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('La imagen supera el máximo permitido de 5 MB.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen seleccionada.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo de imagen.'));
    reader.readAsDataURL(file);
  });

  // Normalizar y optimizar tamaño máximo (640 px) manteniendo transparencia PNG o formato JPG
  const isPng =
    file.type.toLowerCase() === 'image/png' || file.name.toLowerCase().endsWith('.png');
  const outputMime = isPng ? 'image/png' : 'image/jpeg';

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 640;
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w <= 0 || h <= 0) {
        resolve(rawDataUrl);
        return;
      }
      if (w <= maxDim && h <= maxDim && (rawDataUrl.startsWith('data:image/png') || rawDataUrl.startsWith('data:image/jpeg'))) {
        resolve(rawDataUrl);
        return;
      }
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      if (!isPng) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(canvas.toDataURL(outputMime, 0.92));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}
