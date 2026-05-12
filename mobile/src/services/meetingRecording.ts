/**
 * Meeting recording API surface for later phases / SERVICE-CONTRACTS.
 * Phase 2 capture is implemented in `audioService.ts` and MeetingScreen (expo-audio).
 */
import {
  ensureMicPermission,
  enableRecordingAudioMode,
} from './audioService';

export async function startMeetingRecording(): Promise<{ recordingId: string }> {
  const perm = await ensureMicPermission();
  if (!perm.ok) {
    throw new Error(perm.message);
  }
  await enableRecordingAudioMode();
  return { recordingId: `rec_${Date.now()}` };
}

export async function pauseMeetingRecording(_recordingId: string): Promise<void> {
  // Driven by expo-audio AudioRecorder.pause in MeetingScreen (Phase 2).
}

export async function resumeMeetingRecording(_recordingId: string): Promise<void> {
  // Driven by expo-audio AudioRecorder.record in MeetingScreen (Phase 2).
}

export async function stopMeetingRecording(
  _recordingId: string,
): Promise<{ audioUri: string; durationSeconds: number }> {
  // Final file path is produced in MeetingScreen after AudioRecorder.stop + copyAsync.
  return { audioUri: 'mock://audio.wav', durationSeconds: 0 };
}
