import { Capacitor, registerPlugin } from '@capacitor/core';

interface SaveExportPluginResult {
  saved: boolean;
  cancelled: boolean;
  uri?: string;
}

interface SaveExportPlugin {
  saveJson(options: { filename: string; content: string }): Promise<SaveExportPluginResult>;
}

const SaveExport = registerPlugin<SaveExportPlugin>('SaveExport');

export async function exportSaveToDevice(
  filename: string,
  json: string
): Promise<'saved' | 'downloaded' | 'cancelled'> {
  if (Capacitor.isNativePlatform()) {
    const res = await SaveExport.saveJson({ filename, content: json });
    return res.cancelled ? 'cancelled' : 'saved';
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

export async function copySaveToClipboard(json: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(json);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = json;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}
