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
    return {
      id: typeof o.id === 'string' ? o.id : `cal_${Date.now()}_${i}`,
      title: typeof o.title === 'string' ? o.title : 'Calendar item',
      startTimeLabel: typeof o.startTimeLabel === 'string' ? o.startTimeLabel : undefined,
      endTimeLabel: typeof o.endTimeLabel === 'string' ? o.endTimeLabel : undefined,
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

function buildMockStructuredSynthesis(segments: TranscriptSegment[]): LlmStructuredSynthesis {
  const refs = refsFromSegments(segments);
  const first = segments[0];
  const topic = first?.text?.slice(0, 80) || 'General discussion';

  return {
    summary: segments.length
      ? `Mock synthesis anchored on the opening line: "${topic}${topic.length >= 80 ? '…' : ''}"`
      : 'No transcript segments were available for synthesis.',
    bulletPoints: [
      'Align owners for follow-up work this week.',
      'Confirm scope for the next milestone before scheduling reviews.',
      'Capture open questions that still need stakeholder input.',
    ],
    decisions: [
      'Proceed with the agreed direction pending written confirmation from stakeholders.',
      'Defer non-critical items until the next working session.',
    ],
    actionItems: [
      {
        id: 'ai_1',
        title: 'Send recap and owners list to participants',
        dueHint: 'End of week',
        priority: 'high',
        sourceRefs: refs,
      },
      {
        id: 'ai_2',
        title: 'Draft checklist for the next review gate',
        dueHint: 'Next sprint',
        priority: 'medium',
        sourceRefs: refs.slice(0, 1),
      },
    ],
    calendarEvents: [
      {
        id: 'cal_1',
        title: 'Follow-up working session',
        startTimeLabel: 'Next Tue 10:00',
        endTimeLabel: 'Next Tue 10:45',
        notes: 'Review decisions and confirm dates with the team.',
        sourceRefs: refs,
      },
    ],
    peopleMentioned: [
      { name: 'Speaker A', roleHint: 'facilitator', sourceRefs: refs.slice(0, 1) },
      { name: 'Speaker B', roleHint: 'participant', sourceRefs: refs.slice(0, 1) },
    ],
    unidentifiedSpeakers: [
      {
        label: 'Unknown voice #1',
        reason: 'No enrolled voice profile matched this segment.',
        sourceRefs: refs.slice(1, 2).length ? refs.slice(1, 2) : refs.slice(0, 1),
      },
    ],
    projectTags: ['meetings', 'planning', 'aurva-mock'],
    suggestedWikiUpdates: [
      {
        id: 'wiki_1',
        title: 'Link this meeting to the planning thread',
        body: 'Add cross-reference between this recording and ongoing planning notes.',
        sourceRefs: refs,
      },
    ],
  };
}

function mockAssistantChatReply(userText: string, apiHint?: string): string {
  const preview = userText.length > 160 ? `${userText.slice(0, 158)}…` : userText;
  const tail = apiHint
    ? `\n\n(${apiHint})`
    : '\n\nSet EXPO_PUBLIC_API_BASE_URL to your Aurva API origin (see server/) for real replies.';
  return `Aurva is running in **offline mock mode** (no LLM on the device).\n\nYou wrote:\n“${preview}”${tail}`;
}

/**
 * Home / assistant chat — calls `EXPO_PUBLIC_API_BASE_URL` only. Without it, returns a mock string (no client Gemini).
 */
export async function assistantChatReply(userText: string): Promise<string> {
  const base = getRemoteApiBase();
  if (!base) {
    return mockAssistantChatReply(userText);
  }
  const r = await postJson<{ reply?: string }>(`${base}/api/v1/chat`, { text: userText });
  if (r.ok && typeof r.data?.reply === 'string' && r.data.reply.trim()) {
    return r.data.reply.trim();
  }
  console.warn('[llm] remote chat failed:', r.error);
  return mockAssistantChatReply(userText, `API unreachable: ${r.error ?? 'unknown error'}`);
}

/**
 * Structured meeting synthesis — backend only when `EXPO_PUBLIC_API_BASE_URL` is set; otherwise mock JSON.
 */
export async function synthesizeMeetingFromTranscript(input: {
  recordingId?: string;
  segments: TranscriptSegment[];
}): Promise<LlmStructuredSynthesis> {
  void input.recordingId;
  const base = getRemoteApiBase();
  if (!base) {
    await new Promise((r) => setTimeout(r, 400));
    return buildMockStructuredSynthesis(input.segments);
  }
  const r = await postJson<{ text?: string }>(`${base}/api/v1/synthesize`, {
    segments: input.segments,
    recordingId: input.recordingId,
  });
  if (r.ok && typeof r.data?.text === 'string' && r.data.text.trim()) {
    try {
      const parsed = JSON.parse(stripJsonFence(r.data.text)) as Record<string, unknown>;
      return normalizeStructuredFromJson(parsed, input.segments);
    } catch (e) {
      console.warn('[llm] remote synthesis JSON parse failed, using mock:', e);
    }
  } else {
    console.warn('[llm] remote synthesis failed, using mock:', r.error);
  }
  await new Promise((res) => setTimeout(res, 400));
  return buildMockStructuredSynthesis(input.segments);
}
