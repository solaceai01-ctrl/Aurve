/**
 * Local microphone capture, audio session setup, and file persistence.
 * Phase 2 — no cloud STT; callers still use mock text after capture where needed.
 */
import { Platform } from 'react-native';
import {
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import {
  copyAsync,
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
} from 'expo-file-system/legacy';

export type MicPermissionResult =
  | { ok: true }
  | { ok: false; message: string };

const AURVA_REL = 'aurva';

export function isNativeRecordingSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export async function ensureMicPermission(): Promise<MicPermissionResult> {
  if (!isNativeRecordingSupported()) {
    return {
      ok: false,
      message: 'Voice recording is only available on iOS and Android (Expo Go or dev build).',
    };
  }
  const res = await requestRecordingPermissionsAsync();
  if (!res.granted) {
    return {
      ok: false,
      message: 'Microphone access was denied. Enable it in system settings to record.',
    };
  }
  return { ok: true };
}

export async function enableRecordingAudioMode(): Promise<void> {
  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });
}

function baseDir(): string | null {
  const root = documentDirectory;
  if (!root) {
    return null;
  }
  return `${root}${AURVA_REL}/`;
}

export async function ensureAurvaDirectory(): Promise<string> {
  const dir = baseDir();
  if (!dir) {
    throw new Error('Local document directory is not available on this platform.');
  }
  const info = await getInfoAsync(dir);
  if (!info.exists) {
    await makeDirectoryAsync(dir, { intermediates: true });
  }
  return dir;
}

export function pathForMeetingRecording(sessionId: string): string {
  const dir = baseDir();
  if (!dir) return '';
  return `${dir}meeting_${sessionId}.m4a`;
}

export function pathForHomePendingClip(clipId: string): string {
  const dir = baseDir();
  if (!dir) return '';
  return `${dir}home_pending_${clipId}.m4a`;
}

export async function copyRecordingToDocuments(fromUri: string, toUri: string): Promise<void> {
  await ensureAurvaDirectory();
  await copyAsync({ from: fromUri, to: toUri });
}

export async function deleteFileUri(uri: string | null | undefined): Promise<void> {
  if (!uri) return;
  try {
    const info = await getInfoAsync(uri);
    if (info.exists) {
      await deleteAsync(uri, { idempotent: true });
    }
  } catch {
    // best-effort cleanup
  }
}
