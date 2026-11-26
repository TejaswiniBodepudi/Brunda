export const MAX_STUDIO_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_STUDIO_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export type ImageValidationResult =
  | { ok: true }
  | { ok: false; reason: 'type' | 'size' };

/** Validates uploaded reference/inspiration images across studio components. */
export function validateUploadImageFile(file: File): ImageValidationResult {
  if (!ALLOWED_STUDIO_IMAGE_TYPES.has((file.type || '').toLowerCase())) {
    return { ok: false, reason: 'type' };
  }
  if (file.size > MAX_STUDIO_IMAGE_BYTES) {
    return { ok: false, reason: 'size' };
  }
  return { ok: true };
}
