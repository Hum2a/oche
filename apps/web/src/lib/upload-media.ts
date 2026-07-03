import { getAuthHeaders } from './auth-store';

const BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8787';

export type UploadResult = { key: string; kind: 'photo' | 'video'; url: string };
export type UploadProgress = { loaded: number; total: number; percent: number };

/** Upload via XHR so we get progress events and can abort mid-flight. */
export function uploadMedia(
  file: File,
  opts?: { onProgress?: (p: UploadProgress) => void; signal?: AbortSignal },
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}/media/upload`);
    xhr.setRequestHeader('content-type', file.type);
    const authHeaders = getAuthHeaders();
    for (const [k, v] of Object.entries(authHeaders)) xhr.setRequestHeader(k, v);

    const onAbort = () => xhr.abort();
    opts?.signal?.addEventListener('abort', onAbort, { once: true });

    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable || !opts?.onProgress) return;
      opts.onProgress({
        loaded: e.loaded,
        total: e.total,
        percent: Math.min(100, Math.round((e.loaded / e.total) * 100)),
      });
    };

    xhr.onload = () => {
      opts?.signal?.removeEventListener('abort', onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText) as UploadResult);
        return;
      }
      try {
        const body = JSON.parse(xhr.responseText) as { error: string };
        reject(new Error(body.error));
      } catch {
        reject(new Error('Upload failed'));
      }
    };

    xhr.onerror = () => {
      opts?.signal?.removeEventListener('abort', onAbort);
      reject(new Error('Upload failed — check your connection.'));
    };

    xhr.onabort = () => {
      opts?.signal?.removeEventListener('abort', onAbort);
      reject(new Error('Upload cancelled'));
    };

    xhr.send(file);
  });
}
