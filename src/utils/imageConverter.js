const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|bmp|svg|avif|tiff?|ico|heic|heif)$/i;

/**
 * Validate whether a File is an image (by MIME type or common extension).
 */
export const isImageFile = file => {
  if (!file) return false;
  if (file.type && file.type.startsWith('image/')) return true;
  return IMAGE_EXT_REGEX.test(file.name || '');
};

const toWebpFileName = originalName => {
  const clean = String(originalName || 'image').trim();
  const base = clean.replace(/\.[^/.]+$/, '') || 'image';
  return `${base}.webp`;
};

const loadImageElement = objectUrl =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image file.'));
    img.src = objectUrl;
  });

/**
 * Convert any browser-supported image File into a compressed WebP File and base64 Data URL.
 */
export const convertImageToWebP = async (
  file,
  { maxWidth = 1200, maxHeight = 1200, quality = 0.78 } = {}
) => {
  if (!isImageFile(file)) {
    throw new Error('Please select a valid image file (PNG, JPG, JPEG, WebP, GIF, BMP, SVG, AVIF).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const srcWidth = img.naturalWidth || img.width || 1;
    const srcHeight = img.naturalHeight || img.height || 1;

    const scale = Math.min(1, maxWidth / srcWidth, maxHeight / srcHeight);
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image conversion.');
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        result => {
          if (result) resolve(result);
          else reject(new Error('Failed to encode image as WebP.'));
        },
        'image/webp',
        quality
      );
    });

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Failed to read converted WebP image.'));
      };
      reader.onerror = () => reject(new Error('Failed to read converted WebP image.'));
      reader.readAsDataURL(blob);
    });

    const webpName = toWebpFileName(file.name);
    const webpFile = new File([blob], webpName, {
      type: 'image/webp',
      lastModified: Date.now()
    });

    const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

    return {
      file: webpFile,
      dataUrl,
      base64Data,
      contentType: 'image/webp',
      name: webpName,
      size: webpFile.size,
      width: targetWidth,
      height: targetHeight
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};
