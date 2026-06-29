/**
 * XHR-based upload with progress callback.
 * Uploads directly to Supabase Storage REST API for progress tracking,
 * since the JS SDK does not expose upload progress natively.
 */
export function uploadWithProgress(
  file: File,
  path: string,
  supabaseUrl: string,
  token: string,
  onProgress: (percent: number) => void
): Promise<{ error?: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve({});
      } else {
        resolve({ error: `Upload failed: ${xhr.status} ${xhr.statusText}` });
      }
    });

    xhr.addEventListener('error', () => {
      resolve({ error: 'Network error during upload' });
    });

    xhr.addEventListener('abort', () => {
      resolve({ error: 'Upload was cancelled' });
    });

    const url = `${supabaseUrl}/storage/v1/object/ecoexplores-media/${path}`;
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('Cache-Control', 'max-age=31536000');
    xhr.send(file);
  });
}
