import { ACCEPTED_IMAGE_TYPES, LIMITS } from "@/constants/config";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Invalid or corrupted image file."));
    img.src = src;
  });
}

/**
 * Validates and compresses an image file client-side before sending over Socket.io.
 * Preserves GIF animation when within size limits; resizes & compresses JPEG/PNG/WebP.
 */
export async function prepareImageForUpload(file: File): Promise<string> {
  if (
    !ACCEPTED_IMAGE_TYPES.includes(
      file.type as (typeof ACCEPTED_IMAGE_TYPES)[number]
    )
  ) {
    throw new Error("Please select a JPEG, PNG, WebP, or GIF image.");
  }

  if (file.size > LIMITS.IMAGE_MAX_RAW_BYTES) {
    throw new Error("Image must be smaller than 8 MB.");
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  // Preserve animated GIFs directly if within payload cap
  if (file.type === "image/gif") {
    if (rawDataUrl.length > LIMITS.IMAGE_MAX_DATA_URL_CHARS) {
      throw new Error("GIF is too large. Please pick a GIF under 1.5 MB.");
    }
    return rawDataUrl;
  }

  const img = await loadImage(rawDataUrl);
  const maxDim = LIMITS.IMAGE_MAX_DIMENSION;
  let { width, height } = img;

  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Image compression is unavailable in this browser.");
  }

  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = file.type === "image/png" ? "image/webp" : "image/jpeg";
  let compressed = canvas.toDataURL(outputMime, LIMITS.IMAGE_QUALITY);

  // Fallback to slightly lower quality if still over budget
  if (compressed.length > LIMITS.IMAGE_MAX_DATA_URL_CHARS) {
    compressed = canvas.toDataURL("image/jpeg", 0.65);
  }

  if (compressed.length > LIMITS.IMAGE_MAX_DATA_URL_CHARS) {
    throw new Error("Compressed image is still too large. Try a smaller image.");
  }

  return compressed;
}
