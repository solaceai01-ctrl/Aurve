/**
 * Transcription: uses Aurva API `POST /api/v1/transcribe` when `EXPO_PUBLIC_API_BASE_URL` is set.
 * Native: reads local file as base64. Web: use {@link transcribeWebBase64} with MediaRecorder output.
 * Falls back to an in-process mock pipeline when the API is unavailable.
 */
import { Platform } from 'react-native';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { getExpoPublicApiBase } from '../config/publicEnv';
import type { TranscriptionJobStatus, TranscriptionPipelineStage, TranscriptSegment } from '../types';

const STAGE_DELAY_MS = 380;

const recordingIdToAudioUri = new Map<string, string>();

const jobs = new Map<string, TranscriptionJobStatus>();

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function getTranscriptionApiBase(): string | undefined {
  const raw = process.env.EXPO_PUBLIC_AURVA_TRANSCRIPTION_API_URL;
  if (!raw || !String(raw).trim()) return undefined;
  return String(raw).replace(/\/$/, '');
}

/** Call when a local meeting file is saved so {@link transcribeRecording} can resolve audio. */
export function registerRecordingAudioUri(recordingId: string, fileUri: string): void {
  if (recordingId && fileUri) {
    recordingIdToAudioUri.set(recordingId, fileUri);
  }
}

export function unregisterRecordingAudioUri(recordingId: string): void {
  recordingIdToAudioUri.delete(recordingId);
}

function mockSegmentsForUri(fileUri: string): TranscriptSegment[] {
  const hint = fileUri.includes('meeting_') ? 'Meeting audio' : 'Voice clip';
  return [
    {
      id: 'seg1',
      startTime: '00:00',
      endTime: '00:12',
      speakerId: 'spk_you',
      speakerLabel: 'You',
      text: `${hint}: thanks for joining — quick status round.`,
      confidence: 0.91,
    },
    {
      id: 'seg2',
      startTime: '00:12',
      endTime: '00:28',
      speakerId: 'spk_a',
      speakerLabel: 'Speaker A',
      text: 'We should lock scope this week and ship a beta next month.',
      confidence: 0.86,
    },
    {
      id: 'seg3',
      startTime: '00:28',
      endTime: '00:40',
      speakerId: 'spk_you',
      speakerLabel: 'You',
      text: 'Agreed. I will follow up with a written summary after transcription.',
      confidence: 0.88,
    },
  ];
}

function runMockPipeline(jobId: string, fileUri: string): void {
  const advance = async (stage: TranscriptionPipelineStage) => {
    const cur = jobs.get(jobId);
    if (!cur || cur.stage === 'failed') return;
    jobs.set(jobId, { jobId, stage });
    await sleep(STAGE_DELAY_MS);
  };

  void (async () => {
    try {
      await advance('audio_saved');
      await advance('voice_filtered');
      await advance('speakers_separated');
      await advance('transcript_ready');
      const segments = mockSegmentsForUri(fileUri);
      jobs.set(jobId, { jobId, stage: 'completed', segments });
    } catch {
      jobs.set(jobId, {
        jobId,
        stage: 'failed',
        errorMessage: 'Mock transcription pipeline failed.',
      });
    }
  })();
}

function startMockJob(fileUri: string): { jobId: string } {
  const jobId = `mjob_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  jobs.set(jobId, { jobId, stage: 'queued' });
  runMockPipeline(jobId, fileUri);
  return { jobId };
}

async function postTranscribeBase64(audioBase64: string, mimeType: string): Promise<TranscriptSegment[]> {
  const base = getExpoPublicApiBase();
  if (!base) {
    throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
  }
  const res = await fetch(`${base}/api/v1/transcribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType, languageCode: 'en-US' }),
  });
  const data = (await res.json()) as { segments?: TranscriptSegment[]; error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `HTTP ${res.status}`);
  }
  if (!data.segments?.length) {
    throw new Error('Transcription returned no segments');
  }
  return data.segments;
}

/** Web (and tests): send raw base64 audio to Aurva `POST /api/v1/transcribe` (Google Speech-to-Text primary on server when configured). */
export async function transcribeWebBase64(audioBase64: string, mimeType: string): Promise<TranscriptSegment[]> {
  return postTranscribeBase64(audioBase64, mimeType);
}

async function transcribeViaAurvaApi(fileUri: string): Promise<{ jobId: string } | null> {
  const base = getExpoPublicApiBase();
  if (!base || Platform.OS === 'web') {
    return null;
  }
  try {
    const audioBase64 = await readAsStringAsync(fileUri, { encoding: EncodingType.Base64 });
    const lower = fileUri.toLowerCase();
    const mimeType = lower.endsWith('.wav')
      ? 'audio/wav'
      : lower.endsWith('.caf')
        ? 'audio/x-caf'
        : 'audio/mp4';

    const segments = await postTranscribeBase64(audioBase64, mimeType);
    const jobId = `srv_${Date.now()}`;
    jobs.set(jobId, { jobId, stage: 'completed', segments });
    return { jobId };
  } catch (e) {
    console.warn('[transcription] Remote transcribe failed, using mock:', e);
    return null;
  }
}

/**
 * Start transcription from a known recording id (expects prior {@link registerRecordingAudioUri}).
 */
export async function transcribeRecording(recordingId: string): Promise<{ jobId: string }> {
  const uri = recordingIdToAudioUri.get(recordingId);
  if (!uri) {
    throw new Error(`No audio registered for recording "${recordingId}".`);
  }
  return transcribeAudioFile(uri);
}

/**
 * Start transcription from a local `file://` URI (Aurva API on native when configured, else mock).
 */
export async function transcribeAudioFile(fileUri: string): Promise<{ jobId: string }> {
  const remote = await transcribeViaAurvaApi(fileUri);
  if (remote) {
    return remote;
  }
  const legacy = getTranscriptionApiBase();
  if (legacy) {
    console.warn(
      '[transcription] EXPO_PUBLIC_AURVA_TRANSCRIPTION_API_URL is set; remote jobs are not used. Prefer EXPO_PUBLIC_API_BASE_URL + /api/v1/transcribe.',
    );
  }
  return startMockJob(fileUri);
}

export async function getTranscriptionStatus(jobId: string): Promise<TranscriptionJobStatus> {
  const job = jobs.get(jobId);
  if (!job) {
    return { jobId, stage: 'failed', errorMessage: 'Unknown transcription job.' };
  }
  return job;
}

/**
 * Poll until segments are ready (mock) or job fails.
 */
export async function waitForTranscriptionSegments(
  jobId: string,
  onUpdate?: (status: TranscriptionJobStatus) => void,
  pollMs = 120,
): Promise<TranscriptSegment[]> {
  while (true) {
    const status = await getTranscriptionStatus(jobId);
    onUpdate?.(status);
    if (status.stage === 'completed' && status.segments?.length) {
      return status.segments;
    }
    if (status.stage === 'failed') {
      throw new Error(status.errorMessage ?? 'Transcription failed');
    }
    await sleep(pollMs);
  }
}
