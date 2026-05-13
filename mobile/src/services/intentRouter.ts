import type { LlmStructuredSynthesis, PendingConfirmation } from '../types';

function formatRefs(refs: { segmentId: string; startTime?: string; speakerLabel?: string }[]): string {
  if (!refs.length) return '';
  const bits = refs.map((r) => {
    const t = r.startTime ? `@${r.startTime}` : '';
    const sp = r.speakerLabel ? ` ${r.speakerLabel}` : '';
    return `${r.segmentId}${t}${sp}`.trim();
  });
  return `\nSources: ${bits.join('; ')}`;
}

/**
 * Maps LLM structured output into user-reviewable confirmation rows. Calendar / tasks / wiki never apply automatically.
 */
export function routeLlmSynthesisToConfirmations(
  sessionId: string,
  synthesis: LlmStructuredSynthesis,
): PendingConfirmation[] {
  const p = (suffix: string) => `mq_${sessionId}_${suffix}`;
  const out: PendingConfirmation[] = [];

  for (const ev of synthesis.calendarEvents) {
    const rfc =
      ev.startDateTime && ev.endDateTime ? ` · RFC3339: ${ev.startDateTime} → ${ev.endDateTime}` : '';
    out.push({
      id: p(`cal_${ev.id}`),
      title: `Calendar: ${ev.title}`,
      detail: [ev.startTimeLabel, ev.endTimeLabel, ev.notes].filter(Boolean).join(' · ') + rfc + formatRefs(ev.sourceRefs),
      kind: 'calendar',
      localApply: {
        kind: 'calendar',
        title: ev.title,
        startTimeLabel: ev.startTimeLabel,
        endTimeLabel: ev.endTimeLabel,
        startDateTime: ev.startDateTime,
        endDateTime: ev.endDateTime,
      },
    });
  }

  for (const task of synthesis.actionItems) {
    const due = task.dueHint ? `Due: ${task.dueHint}. ` : '';
    const pr = task.priority ? `Priority: ${task.priority}. ` : '';
    out.push({
      id: p(`task_${task.id}`),
      title: `Task: ${task.title}`,
      detail: `${due}${pr}${task.title}`.trim() + formatRefs(task.sourceRefs),
      kind: 'task',
      localApply: {
        kind: 'task',
        title: task.title,
        dueHint: task.dueHint,
        priority: task.priority,
      },
    });
  }

  for (const w of synthesis.suggestedWikiUpdates) {
    out.push({
      id: p(`mem_${w.id}`),
      title: `Memory / wiki: ${w.title}`,
      detail: `${w.body}${formatRefs(w.sourceRefs)}`,
      kind: 'memory',
      memoryWikiProposal: {
        proposalId: w.id,
        title: w.title,
        body: w.body,
        sourceRefs: w.sourceRefs,
        recordingSessionId: sessionId,
      },
    });
  }

  return out;
}
