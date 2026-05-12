import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import JSZip from 'jszip';
import type { ChatMessage, Person, Recording } from '../types';

export type AurvaExportBundle = {
  exportVersion: 1;
  exportedAt: string;
  recordings: Recording[];
  people: Person[];
  chatMessages: ChatMessage[];
};

export async function buildAurvaExportZip(bundle: AurvaExportBundle): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file('aurva-export.json', JSON.stringify(bundle, null, 2));
  zip.file(
    'README.txt',
    [
      'Aurva data export (Phase 7)',
      '',
      'Contains aurva-export.json with recordings, people, and home chat messages.',
      'Local wiki markdown is not included in this archive.',
      '',
    ].join('\n'),
  );
  return zip.generateAsync({ type: 'uint8array' });
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return globalThis.btoa(binary);
}

export async function shareExportZip(bundle: AurvaExportBundle): Promise<{ ok: boolean; message: string }> {
  try {
    const bytes = await buildAurvaExportZip(bundle);
    const name = `aurva-export-${new Date().toISOString().slice(0, 10)}.zip`;

    if (Platform.OS === 'web') {
      if (typeof document === 'undefined') {
        return { ok: false, message: 'Download is not available in this environment.' };
      }
      const blob = new Blob([Uint8Array.from(bytes)], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
      return { ok: true, message: 'Download started in your browser.' };
    }

    const base64 = uint8ToBase64(bytes);
    const dir = FileSystem.cacheDirectory;
    if (!dir) {
      return { ok: false, message: 'No cache directory available for export.' };
    }
    const dest = `${dir}${name}`;
    await FileSystem.writeAsStringAsync(dest, base64, { encoding: 'base64' });
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      return { ok: false, message: 'Sharing is not available on this device.' };
    }
    await Sharing.shareAsync(dest, { mimeType: 'application/zip', dialogTitle: 'Export Aurva data' });
    return { ok: true, message: 'Share sheet opened.' };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Export failed.';
    return { ok: false, message: msg };
  }
}
