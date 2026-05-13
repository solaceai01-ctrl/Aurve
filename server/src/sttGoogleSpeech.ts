/**
 * Google Cloud Speech-to-Text (v1) — primary STT path when credentials are available.
 * Uses Application Default Credentials: set `GOOGLE_APPLICATION_CREDENTIALS` to a service-account JSON path
 * with the Speech-to-Text API enabled for the project.
 */
import { SpeechClient } from '@google-cloud/speech';
import type { TranscriptSegmentJson } from './transcribeTypes.js';

let client: SpeechClient | null | undefined;

function getSpeechClient(): SpeechClient | null {
  if (client !== undefined) return client;
  try {
    client = new SpeechClient();
  } catch {
    client = null;
  }
  return client;
}

function recognitionConfig(mimeType: string, languageCode: string) {
  const m = mimeType.toLowerCase();
  const lang = languageCode.replace('_', '-').split('-')[0] ?? 'en';
  if (m.includes('webm')) {
    return {
      encoding: 'WEBM_OPUS' as const,
      sampleRateHertz: 48000,
      languageCode: lang,
      enableAutomaticPunctuation: true,
      model: 'latest_long',
    };
  }
  if (m.includes('wav')) {
    return {
      encoding: 'LINEAR16' as const,
      sampleRateHertz: 16000,
      languageCode: lang,
      enableAutomaticPunctuation: true,
      model: 'latest_long',
    };
  }
  if (m.includes('mp3') || m.includes('mpeg')) {
    return {
      encoding: 'MP3' as const,
      languageCode: lang,
      enableAutomaticPunctuation: true,
      model: 'latest_long',
    };
  }
  // AAC in MP4 / M4A — let API detect when possible (encoding omitted)
  return {
    languageCode: lang,
    enableAutomaticPunctuation: true,
    model: 'latest_long',
  };
}

function resultsToSegments(response: {
  results?: Array<{
    alternatives?: Array<{ transcript?: string; confidence?: number }>;
  }>;
}): TranscriptSegmentJson[] {
  const out: TranscriptSegmentJson[] = [];
  let i = 0;
  for (const result of response.results ?? []) {
    const alt = result.alternatives?.[0];
    const text = alt?.transcript?.trim();
    if (!text) continue;
    i += 1;
    out.push({
      id: `stt_${i}`,
      startTime: `00:${String(i).padStart(2, '0')}`,
      speakerId: 'spk_1',
      speakerLabel: 'Speaker 1',
      text,
      confidence: typeof alt?.confidence === 'number' ? alt.confidence : undefined,
    });
  }
  return out;
}

export function isSpeechToTextLikelyConfigured(): boolean {
  return Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim() || process.env.GOOGLE_CLOUD_PROJECT?.trim());
}

export async function transcribeWithGoogleSpeechToText(
  audioBase64: string,
  mimeType: string,
  languageCode: string,
): Promise<TranscriptSegmentJson[]> {
  const c = getSpeechClient();
  if (!c) {
    throw new Error('Speech-to-Text client unavailable (check GOOGLE_APPLICATION_CREDENTIALS / ADC)');
  }
  const audioBytes = Buffer.from(audioBase64, 'base64');
  if (audioBytes.length < 256) {
    throw new Error('Audio too short for Speech-to-Text');
  }
  const cfg = recognitionConfig(mimeType, languageCode);
  const [response] = await c.recognize({
    config: cfg,
    audio: { content: audioBytes },
  });
  const segments = resultsToSegments(
    response as unknown as {
      results?: Array<{ alternatives?: Array<{ transcript?: string; confidence?: number }> }>;
    },
  );
  if (!segments.length) {
    throw new Error('Speech-to-Text returned no transcript');
  }
  return segments;
}
