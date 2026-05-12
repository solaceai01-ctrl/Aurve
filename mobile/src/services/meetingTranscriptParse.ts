import type { TranscriptSegment } from '../types';

function asNonEmptyString(v: unknown, fallback: string): string {
  if (typeof v === 'string' && v.trim()) return v.trim();
  return fallback;
}

function segmentFromUnknown(raw: unknown, index: number): TranscriptSegment | null {
  if (typeof raw !== 'object' || !raw) return null;
  const o = raw as Record<string, unknown>;
  const text = asNonEmptyString(o.text, '');
  if (!text) return null;
  const id = asNonEmptyString(o.id, `seg_${index + 1}`);
  const startTime = asNonEmptyString(o.startTime, '00:00');
  const speakerLabel = asNonEmptyString(
    o.speakerLabel ?? o.speaker ?? o.name,
    `Speaker ${index + 1}`,
  );
  const speakerId = asNonEmptyString(o.speakerId, `spk_${index + 1}`);
  const endTime = typeof o.endTime === 'string' && o.endTime.trim() ? o.endTime.trim() : undefined;
  const confidence =
    typeof o.confidence === 'number' && Number.isFinite(o.confidence) ? o.confidence : undefined;
  return { id, startTime, endTime, speakerId, speakerLabel, text, confidence };
}

/**
 * Accepts either a JSON array of segment-like objects or `{ "segments": [...] }`.
 */
export function parseMeetingTranscriptJson(raw: unknown):
  | { ok: true; segments: TranscriptSegment[] }
  | { ok: false; error: string } {
  let arr: unknown[];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'object' && raw && Array.isArray((raw as { segments?: unknown }).segments)) {
    arr = (raw as { segments: unknown[] }).segments;
  } else {
    return { ok: false, error: 'Expected a JSON array of segments, or an object with a "segments" array.' };
  }
  if (arr.length === 0) {
    return { ok: false, error: 'Transcript array is empty.' };
  }
  const segments: TranscriptSegment[] = [];
  for (let i = 0; i < arr.length; i++) {
    const seg = segmentFromUnknown(arr[i], i);
    if (!seg) {
      return { ok: false, error: `Segment at index ${i} is missing required fields (need at least "text").` };
    }
    segments.push(seg);
  }
  return { ok: true, segments };
}
