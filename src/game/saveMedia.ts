import { RenderedVideoResult } from './bbsTypes';

interface AndroidMediaBridgeApi {
  canSaveDirectly?: () => boolean;
  hasStoragePermission?: () => boolean;
  requestStoragePermission?: () => void;
  beginSave: (filename: string, mimeType: string) => string;
  appendChunk: (token: string, base64Chunk: string) => boolean;
  finishSave: (token: string) => boolean;
  cancelSave: (token: string) => void;
  shareLastSavedVideo?: () => boolean;
}

function getAndroidBridge(): AndroidMediaBridgeApi | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & { AndroidMediaBridge?: AndroidMediaBridgeApi };
  const bridge = win.AndroidMediaBridge;
  if (
    bridge &&
    typeof bridge.beginSave === 'function' &&
    typeof bridge.appendChunk === 'function' &&
    typeof bridge.finishSave === 'function'
  ) {
    return bridge;
  }
  return null;
}

export function hasNativeGalleryBridge(): boolean {
  return Boolean(getAndroidBridge());
}

function uint8ToBase64(bytes: Uint8Array): string {
  const step = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(bytes.length, i + step));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export type SaveVideoOutcome =
  | { ok: true; method: 'gallery' | 'download'; message: string }
  | { ok: false; message: string };

/**
 * Saves a rendered video directly into Android Gallery (Movies/Minecraft2) when
 * running inside the APK via chunked MediaStore streaming, or triggers a clean
 * browser download otherwise.
 */
export async function saveVideoToGalleryOrDevice(
  video: RenderedVideoResult,
  onProgress?: (pct: number) => void
): Promise<SaveVideoOutcome> {
  const bridge = getAndroidBridge();
  if (bridge) {
    let token = '';
    try {
      token = bridge.beginSave(video.filename, video.mimeType);
      if (token === 'NEED_PERMISSION') {
        return {
          ok: false,
          message: 'Allow storage permission, then tap Save to Gallery again.',
        };
      }
      if (!token) {
        return {
          ok: false,
          message: 'Could not open Gallery storage. Please try again.',
        };
      }

      const chunkSize = 256 * 1024;
      const total = Math.max(1, video.blob.size);
      for (let offset = 0; offset < video.blob.size; offset += chunkSize) {
        const buf = await video.blob.slice(offset, offset + chunkSize).arrayBuffer();
        const b64 = uint8ToBase64(new Uint8Array(buf));
        const okChunk = bridge.appendChunk(token, b64);
        if (!okChunk) {
          bridge.cancelSave(token);
          return { ok: false, message: 'Failed while writing video to Gallery.' };
        }
        onProgress?.(Math.min(99, Math.round(((offset + buf.byteLength) / total) * 100)));
        // Yield briefly so UI spinner stays smooth on large HD clips
        await new Promise((r) => window.setTimeout(r, 0));
      }

      const finished = bridge.finishSave(token);
      if (!finished) {
        return { ok: false, message: 'Could not finalize video in Gallery.' };
      }
      onProgress?.(100);
      return {
        ok: true,
        method: 'gallery',
        message: 'Saved to Gallery → Movies / Minecraft2!',
      };
    } catch {
      if (token && token !== 'NEED_PERMISSION') {
        try {
          bridge.cancelSave(token);
        } catch {
          // ignore
        }
      }
      return { ok: false, message: 'Error saving video to Gallery.' };
    }
  }

  // Standard browser fallback (Chrome, Safari, Firefox, Edge)
  try {
    const a = document.createElement('a');
    a.href = video.url;
    a.download = video.filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => a.remove(), 400);
    onProgress?.(100);
    return {
      ok: true,
      method: 'download',
      message: 'Downloaded! Check your Files / Downloads app (or tap Share to save to Gallery).',
    };
  } catch {
    return {
      ok: false,
      message: 'Download blocked by browser. Tap Share to save the video.',
    };
  }
}

export async function shareRenderedVideoFile(
  video: RenderedVideoResult,
  savedToGalleryAlready: boolean
): Promise<{ ok: boolean; message: string }> {
  const bridge = getAndroidBridge();
  if (bridge && typeof bridge.shareLastSavedVideo === 'function') {
    if (!savedToGalleryAlready) {
      const saved = await saveVideoToGalleryOrDevice(video);
      if (!saved.ok) return { ok: false, message: saved.message };
    }
    const launched = bridge.shareLastSavedVideo();
    return launched
      ? { ok: true, message: 'Opening share menu…' }
      : { ok: false, message: 'Tap Save to Gallery first, then Share.' };
  }

  try {
    const file = new File([video.blob], video.filename, { type: video.mimeType });
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };
    if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
      await nav.share({
        files: [file],
        title: 'Minecraft 2 Studio Render',
      });
      return { ok: true, message: 'Video shared / saved!' };
    }
    return {
      ok: false,
      message: 'Direct Share is not available here — tap Save to Gallery / Download.',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: true, message: '' };
    }
    return {
      ok: false,
      message: 'Share failed — tap Save to Gallery / Download instead.',
    };
  }
}

export async function saveBm2FilmFile(
  jsonText: string,
  filename: string
): Promise<{ ok: boolean; message: string }> {
  const safeName = filename.toLowerCase().endsWith('.bm2') ? filename : `${filename}.bm2`;
  const blob = new Blob([jsonText], { type: 'application/octet-stream' });
  const bridge = getAndroidBridge();
  if (bridge) {
    let token = '';
    try {
      token = bridge.beginSave(safeName, 'application/octet-stream');
      if (token === 'NEED_PERMISSION') {
        return { ok: false, message: 'Allow storage permission, then tap Save Film again.' };
      }
      if (!token) {
        return { ok: false, message: 'Could not open Downloads folder.' };
      }
      const chunkSize = 256 * 1024;
      for (let offset = 0; offset < blob.size; offset += chunkSize) {
        const buf = await blob.slice(offset, offset + chunkSize).arrayBuffer();
        const b64 = uint8ToBase64(new Uint8Array(buf));
        if (!bridge.appendChunk(token, b64)) {
          bridge.cancelSave(token);
          return { ok: false, message: 'Failed while writing .bm2 film file.' };
        }
        await new Promise((r) => window.setTimeout(r, 0));
      }
      if (!bridge.finishSave(token)) {
        return { ok: false, message: 'Could not finalize .bm2 film file.' };
      }
      return { ok: true, message: `Saved ${safeName} → Downloads / Minecraft2!` };
    } catch {
      if (token && token !== 'NEED_PERMISSION') {
        try {
          bridge.cancelSave(token);
        } catch {
          // ignore
        }
      }
      return { ok: false, message: 'Error saving .bm2 film file.' };
    }
  }

  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 10000);
    return { ok: true, message: `Saved film: ${safeName}` };
  } catch {
    return { ok: false, message: 'Could not download .bm2 film file.' };
  }
}

export async function saveM2sSkinFile(
  jsonText: string,
  filename: string
): Promise<{ ok: boolean; message: string }> {
  const safeName = filename.toLowerCase().endsWith('.m2s') ? filename : `${filename}.m2s`;
  const blob = new Blob([jsonText], { type: 'application/octet-stream' });
  const bridge = getAndroidBridge();
  if (bridge) {
    let token = '';
    try {
      token = bridge.beginSave(safeName, 'application/octet-stream');
      if (token === 'NEED_PERMISSION') {
        return { ok: false, message: 'Allow storage permission, then tap Export .m2s again.' };
      }
      if (!token) {
        return { ok: false, message: 'Could not open Downloads folder.' };
      }
      const chunkSize = 256 * 1024;
      for (let offset = 0; offset < blob.size; offset += chunkSize) {
        const buf = await blob.slice(offset, offset + chunkSize).arrayBuffer();
        const b64 = uint8ToBase64(new Uint8Array(buf));
        if (!bridge.appendChunk(token, b64)) {
          bridge.cancelSave(token);
          return { ok: false, message: 'Failed while writing .m2s skin file.' };
        }
        await new Promise((r) => window.setTimeout(r, 0));
      }
      if (!bridge.finishSave(token)) {
        return { ok: false, message: 'Could not finalize .m2s skin file.' };
      }
      return { ok: true, message: `Saved ${safeName} → Downloads / Minecraft2!` };
    } catch {
      if (token && token !== 'NEED_PERMISSION') {
        try {
          bridge.cancelSave(token);
        } catch {
          // ignore
        }
      }
      return { ok: false, message: 'Error saving .m2s skin file.' };
    }
  }

  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 10000);
    return { ok: true, message: `Exported skin model: ${safeName}` };
  } catch {
    return { ok: false, message: 'Could not download .m2s skin file.' };
  }
}

export async function saveM2eEmoteFile(
  jsonText: string,
  filename: string
): Promise<{ ok: boolean; message: string }> {
  const safeName = filename.toLowerCase().endsWith('.m2e') ? filename : `${filename}.m2e`;
  const blob = new Blob([jsonText], { type: 'application/octet-stream' });
  const bridge = getAndroidBridge();
  if (bridge) {
    let token = '';
    try {
      token = bridge.beginSave(safeName, 'application/octet-stream');
      if (token === 'NEED_PERMISSION') {
        return { ok: false, message: 'Allow storage permission, then tap Export .m2e again.' };
      }
      if (!token) {
        return { ok: false, message: 'Could not open Downloads folder.' };
      }
      const chunkSize = 256 * 1024;
      for (let offset = 0; offset < blob.size; offset += chunkSize) {
        const buf = await blob.slice(offset, offset + chunkSize).arrayBuffer();
        const b64 = uint8ToBase64(new Uint8Array(buf));
        if (!bridge.appendChunk(token, b64)) {
          bridge.cancelSave(token);
          return { ok: false, message: 'Failed while writing .m2e emote file.' };
        }
        await new Promise((r) => window.setTimeout(r, 0));
      }
      if (!bridge.finishSave(token)) {
        return { ok: false, message: 'Could not finalize .m2e emote file.' };
      }
      return { ok: true, message: `Saved ${safeName} → Downloads / Minecraft2!` };
    } catch {
      if (token && token !== 'NEED_PERMISSION') {
        try {
          bridge.cancelSave(token);
        } catch {
          // ignore
        }
      }
      return { ok: false, message: 'Error saving .m2e emote file.' };
    }
  }

  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 10000);
    return { ok: true, message: `Exported emote: ${safeName}` };
  } catch {
    return { ok: false, message: 'Could not download .m2e emote file.' };
  }
}

