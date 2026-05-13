import { geminiGenerateContent, getGeminiKey } from './gemini.js';
import { isSpeechToTextLikelyConfigured, transcribeWithGoogleSpeechToText } from './sttGoogleSpeech.js';
import type { TranscriptSegmentJson } from './transcribeTypes.js';

export type { TranscriptSegmentJson } from './transcribeTypes.js';

const MAX_AUDIO_BASE64_CHARS = 18_000_000;

function stripJsonFence(raw: string): string {
  let t = raw.trim();
  if (t.startsWith('```')) {
    t = t.replace(/^```(?:json)?\s*/i, '');
    t = t.replace(/\s*```\s*$/i, '');
  }
  return t.trim();
}

function normalizeSegments(parsed: unknown): TranscriptSegmentJson[] {
  if (!Array.isArray(parsed)) return [];
  const out: TranscriptSegmentJson[] = [];
  for (let i = 0; i < parsed.length; i++) {
    const row = parsed[i];
    if (typeof row !== 'object' || !row) continue;
    const o = row as Record<string, unknown>;
    const text = typeof o.text === 'string' ? o.text.trim() : '';
    if (!text) continue;
    out.push({
      id: typeof o.id === 'string' && o.id.trim() ? o.id.trim() : `seg_${i + 1}`,
      startTime: typeof o.startTime === 'string' && o.startTime.trim() ? o.startTime.trim() : '00:00',
      endTime: typeof o.endTime === 'string' && o.endTime.trim() ? o.endTime.trim() : undefined,
      speakerId:
        typeof o.speakerId === 'string' && o.speakerId.trim() ? o.speakerId.trim() : `spk_${i + 1}`,
      speakerLabel:
        typeof o.speakerLabel === 'string' && o.speakerLabel.trim()
          ? o.speakerLabel.trim()
          : typeof o.speaker === 'string' && o.speaker.trim()
            ? o.speaker.trim()
            : `Speaker ${i + 1}`,
      text,
      confidence: typeof o.confidence === 'number' && Number.isFinite(o.confidence) ? o.confidence : undefined,
    });
  }
  return out;
}

/**
 * Transcribe short meeting audio using Gemini multimodal (same GEMINI_API_KEY as /chat).
 * For very long audio, split or use dedicated Google Cloud Speech-to-Text in production.
 */
export async function transcribeAudioWithGemini(
  audioBase64: string,
  mimeType: string,
  languageCode = 'en-US',
): Promise<TranscriptSegmentJson[]> {
  if (!getGeminiKey()) {
    throw new Error('GEMINI_API_KEY is not set on the server');
  }
  if (!audioBase64 || typeof audioBase64 !== 'string') {
    throw new Error('Missing audio payload');
  }
  if (audioBase64.length > MAX_AUDIO_BASE64_CHARS) {
    throw new Error('Audio payload too large for this endpoint');
  }
  const safeMime = mimeType && mimeType.trim() ? mimeType.trim().slice(0, 64) : 'application/octet-stream';

  const prompt = `You are a precise transcription engine. Listen to the attached audio and return ONLY valid JSON (no markdown fences): a JSON array of transcript segments.
Each segment must be an object with keys: id (string, unique), startTime (string like 00:00 or mm:ss), endTime (optional string), speakerId (string), speakerLabel (short human label), text (verbatim words), confidence (optional number 0-1).
Use language hints where helpful: primary language ${languageCode}.
If there is only one speaker, still label segments sensibly by time breaks (roughly every 20-45 seconds of speech).
If audio is silent or unintelligible, return one segment with text explaining that.`;

  const raw = await geminiGenerateContent({
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          { inlineData: { mimeType: safeMime, data: audioBase64 } },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
    },
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFence(raw)) as unknown;
  } catch {
    throw new Error('Model did not return valid JSON');
  }
  const segments = normalizeSegments(parsed);
  if (!segments.length) {
    throw new Error('No transcript segments produced');
  }
  return segments;
}

/**
 * Primary STT entry: `STT_PROVIDER=speech` (Speech-to-Text only), `gemini`, or `auto` (Speech first when ADC looks configured, else Gemini).
 */
export async function transcribeAudioPrimary(
  audioBase64: string,
  mimeType: string,
  languageCode = 'en-US',
): Promise<TranscriptSegmentJson[]> {
  const mode = (process.env.STT_PROVIDER || 'auto').toLowerCase();
  if (mode === 'gemini') {
    return transcribeAudioWithGemini(audioBase64, mimeType, languageCode);
  }
  if (mode === 'speech') {
    return transcribeWithGoogleSpeechToText(audioBase64, mimeType, languageCode);
  }
  if (isSpeechToTextLikelyConfigured()) {
    try {
      return await transcribeWithGoogleSpeechToText(audioBase64, mimeType, languageCode);
    } catch (e) {
      console.warn('[transcribe] Speech-to-Text failed, falling back to Gemini:', e);
    }
  }
  return transcribeAudioWithGemini(audioBase64, mimeType, languageCode);
}
