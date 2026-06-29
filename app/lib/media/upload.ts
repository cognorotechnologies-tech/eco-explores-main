import { createClient } from '@/lib/supabase/browser';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export interface UploadResult {
  success: boolean;
  url?: string;
  filename: string;
  error?: string;
}

/**
 * Validates a file for upload eligibility.
 * Returns an error string if invalid, or null if valid.
 */
export function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Invalid file type: ${file.type}. Allowed: JPEG, PNG, WebP, AVIF.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 10MB.`;
  }
  return null;
}

/**
 * Generates a safe storage path with timestamp prefix.
 */
function generateSafePath(filename: string): string {
  const timestamp = Date.now();
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${timestamp}_${safeName}`;
}

/**
 * Uploads a media file to Supabase Storage `ecoexplores-media` bucket.
 * Returns { success, url, filename, error }.
 */
export async function uploadMediaFile(file: File): Promise<UploadResult> {
  const validationError = validateFile(file);
  if (validationError) {
    return { success: false, filename: file.name, error: validationError };
  }

  const supabase = createClient();
  const path = generateSafePath(file.name);

  const { data, error } = await supabase.storage
    .from('ecoexplores-media')
    .upload(path, file, {
      cacheControl: '31536000',
      upsert: false,
    });

  if (error) {
    return { success: false, filename: file.name, error: error.message };
  }

  const { data: urlData } = supabase.storage
    .from('ecoexplores-media')
    .getPublicUrl(data.path);

  return {
    success: true,
    url: urlData.publicUrl,
    filename: file.name,
  };
}
