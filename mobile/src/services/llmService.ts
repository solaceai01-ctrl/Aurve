import type { LlmStructuredSynthesis, TranscriptSegment, TranscriptSourceRef } from '../types';

/** Backend API origin only (`EXPO_PUBLIC_*` is inlined at build; never put Gemini keys here). */
function getRemoteApiBase(): string | undefined {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  return raw.trim().replace(/\/+$/, '');
}

async function postJson<T>(url: string, body: unknown): Promise<{ ok: boolean; data?: T; error?: string }> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let data: (T & { error?: string }) | undefined;
    if (text.trim()) {
      try {
        data = JSON.parse(text) as T & { error?: string };
      } catch {
        if (!res.ok) {
          return {
            ok: false,
            error: `HTTP ${res.status}: ${text.slice(0, 200).replace(/\s+/g, ' ')}`,
          };
        }
        return { ok: false, error: 'Server returned non-JSON body' };
      }
    }
    if (!res.ok) {
      const err =
        data && typeof (data as { error?: unknown }).error === 'string'
          ? (data as { error: string }).error
          : `HTTP ${res.status}`;
      return { ok: false, error: err };
    }
    if (!data) {
      return { ok: false, error: 'Empty response body' };
    }
    return { ok: true, data: data as T };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Network error';
    return { ok: false, error: msg };
  }
}

function stripJsonFence(raw: string): string {
  let t = raw.trim();
  if (t.startsWith('```')) {
    t = t.replace(/^```(?:json)?\s*/i, '');
    t = t.replace(/\s*```\s*$/i, '');
  }
  return t.trim();
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === 'string');
}

function asSourceRefs(v: unknown, fallback: TranscriptSourceRef[]): TranscriptSourceRef[] {
  if (!Array.isArray(v) || v.length === 0) return fallback;
  const out: TranscriptSourceRef[] = [];
  for (const item of v) {
    if (typeof item !== 'object' || !item || !('segmentId' in item)) continue;
    const o = item as Record<string, unknown>;
    out.push({
      segmentId: String(o.segmentId),
      startTime: typeof o.startTime === 'string' ? o.startTime : undefined,
      endTime: typeof o.endTime === 'string' ? o.endTime : undefined,
      speakerLabel: typeof o.speakerLabel === 'string' ? o.speakerLabel : undefined,
    });
  }
  return out.length ? out : fallback;
}

function normalizePriority(v: unknown): 'low' | 'medium' | 'high' {
  return v === 'low' || v === 'high' || v === 'medium' ? v : 'medium';
}

function normalizeStructuredFromJson(
  parsed: Record<string, unknown>,
  segments: TranscriptSegment[],
): LlmStructuredSynthesis {
  const fallbackRefs: TranscriptSourceRef[] = refsFromSegments(segments);
  const summary =
    typeof parsed.summary === 'string' && parsed.summary.trim()
      ? parsed.summary.trim()
      : 'Summary unavailable.';
  const bulletPoints = asStringArray(parsed.bulletPoints);
  const decisions = asStringArray(parsed.decisions);

  const actionItemsRaw = Array.isArray(parsed.actionItems) ? parsed.actionItems : [];
  const actionItems = actionItemsRaw.map((it, i) => {
    const o = typeof it === 'object' && it ? (it as Record<string, unknown>) : {};
    return {
      id: typeof o.id === 'string' ? o.id : `ai_${Date.now()}_${i}`,
      title: typeof o.title === 'string' ? o.title : 'Untitled action',
      dueHint: typeof o.dueHint === 'string' ? o.dueHint : undefined,
      priority: normalizePriority(o.priority),
      sourceRefs: asSourceRefs(o.sourceRefs, fallbackRefs),
    };
  });

  const calRaw = Array.isArray(parsed.calendarEvents) ? parsed.calendarEvents : [];
    const calendarEvents = calRaw.map((it, i) => {
    const o = typeof it === 'object' && it ? (it as Record<string, unknown>) : {};
    const startDateTime = typeof o.startDateTime === 'string' ? o.startDateTime : undefined;
    const endDateTime = typeof o.endDateTime === 'string' ? o.endDateTime : undefined;
    return {
      id: typeof o.id === 'string' ? o.id : `cal_${Date.now()}_${i}`,
      title: typeof o.title === 'string' ? o.title : 'Calendar item',
      startTimeLabel: typeof o.startTimeLabel === 'string' ? o.startTimeLabel : undefined,
      endTimeLabel: typeof o.endTimeLabel === 'string' ? o.endTimeLabel : undefined,
      startDateTime,
      endDateTime,
      notes: typeof o.notes === 'string' ? o.notes : undefined,
      sourceRefs: asSourceRefs(o.sourceRefs, fallbackRefs),
    };
  });

  const peopleRaw = Array.isArray(parsed.peopleMentioned) ? parsed.peopleMentioned : [];
  const peopleMentioned = peopleRaw.map((it) => {
    const o = typeof it === 'object' && it ? (it as Record<string, unknown>) : {};
    return {
      name: typeof o.name === 'string' ? o.name : 'Unknown',
      roleHint: typeof o.roleHint === 'string' ? o.roleHint : undefined,
      sourceRefs: asSourceRefs(o.sourceRefs, fallbackRefs),
    };
  });

  const unRaw = Array.isArray(parsed.unidentifiedSpeakers) ? parsed.unidentifiedSpeakers : [];
  const unidentifiedSpeakers = unRaw.map((it, i) => {
    const o = typeof it === 'object' && it ? (it as Record<string, unknown>) : {};
    return {
      label: typeof o.label === 'string' ? o.label : `Speaker ${i + 1}`,
      reason: typeof o.reason === 'string' ? o.reason : undefined,
      sourceRefs: asSourceRefs(o.sourceRefs, fallbackRefs),
    };
  });

  const projectTags = asStringArray(parsed.projectTags);
  const wikiRaw = Array.isArray(parsed.suggestedWikiUpdates) ? parsed.suggestedWikiUpdates : [];
  const suggestedWikiUpdates = wikiRaw.map((it, i) => {
    const o = typeof it === 'object' && it ? (it as Record<string, unknown>) : {};
    return {
      id: typeof o.id === 'string' ? o.id : `wiki_${Date.now()}_${i}`,
      title: typeof o.title === 'string' ? o.title : 'Wiki update',
      body: typeof o.body === 'string' ? o.body : '',
      sourceRefs: asSourceRefs(o.sourceRefs, fallbackRefs),
    };
  });

  return {
    summary,
    bulletPoints: bulletPoints.length ? bulletPoints : ['(No bullet list returned.)'],
    decisions: decisions.length ? decisions : ['(No explicit decisions extracted.)'],
    actionItems: actionItems.length
      ? actionItems
      : [
          {
            id: `ai_${Date.now()}`,
            title: 'Review transcript for follow-ups',
            dueHint: 'This week',
            priority: 'medium',
            sourceRefs: fallbackRefs,
          },
        ],
    calendarEvents: calendarEvents.length ? calendarEvents : [],
    peopleMentioned: peopleMentioned.length ? peopleMentioned : [],
    unidentifiedSpeakers: unidentifiedSpeakers.length ? unidentifiedSpeakers : [],
    projectTags: projectTags.length ? projectTags : ['meeting'],
    suggestedWikiUpdates: suggestedWikiUpdates.length
      ? suggestedWikiUpdates
      : [
          {
            id: `wiki_${Date.now()}`,
            title: 'Archive meeting notes',
            body: 'Link this synthesis to your team wiki when ready.',
            sourceRefs: fallbackRefs,
          },
        ],
  };
}

function refsFromSegments(segments: TranscriptSegment[]): TranscriptSourceRef[] {
  if (!segments.length) {
    return [{ segmentId: 'n/a' }];
  }
  return segments.slice(0, 3).map((s) => ({
    segmentId: s.id,
    startTime: s.startTime,
    endTime: s.endTime,
    speakerLabel: s.speakerLabel,
  }));
}

/** Backend is required. We never fake an answer — show the real error so the user knows. */
export async function assistantChatReply(userText: string): Promise<string> {
  const base = getRemoteApiBase();
  if (!base) {
    return '⚠ Aurva backend not configured. Set EXPO_PUBLIC_API_BASE_URL in your deploy environment and rebuild.';
  }
  const r = await postJson<{ reply?: string }>(`${base}/api/v1/chat`, { text: userText });
  if (r.ok && typeof r.data?.reply === 'string' && r.data.reply.trim()) {
    return r.data.reply.trim();
  }
  console.warn('[llm] remote chat failed:', r.error);
  return `⚠ Aurva backend unreachable: ${r.error ?? 'unknown error'}`;
}

/** Backend is required. Throws so the caller can show the failure as a banner instead of fabricating a synthesis. */
export async function synthesizeMeetingFromTranscript(input: {
  recordingId?: string;
  segments: TranscriptSegment[];
  meetingAnchorIso?: string;
}): Promise<LlmStructuredSynthesis> {
  void input.recordingId;
  const base = getRemoteApiBase();
  if (!base) {
    throw new Error('Aurva backend not configured (EXPO_PUBLIC_API_BASE_URL is missing).');
  }
  const r = await postJson<{ text?: string }>(`${base}/api/v1/synthesize`, {
    segments: input.segments,
    recordingId: input.recordingId,
    meetingAnchorIso: input.meetingAnchorIso ?? new Date().toISOString(),
  });
  if (!r.ok || typeof r.data?.text !== 'string' || !r.data.text.trim()) {
    throw new Error(`Synthesis failed: ${r.error ?? 'no response from backend'}`);
  }
  try {
    const parsed = JSON.parse(stripJsonFence(r.data.text)) as Record<string, unknown>;
    return normalizeStructuredFromJson(parsed, input.segments);
  } catch (e) {
    throw new Error(
      `Synthesis returned invalid JSON: ${e instanceof Error ? e.message : 'parse error'}`,
    );
  }
}
