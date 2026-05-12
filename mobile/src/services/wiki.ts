import type { SynthesisResult, WikiUpdateResult } from '../types';
import { appendConversationLogLine } from './wikiService';

/** Bridge for callers still using {@link SynthesisResult} — logs a line to local `log.md`. */
export async function updateWikiFromSynthesis(
  recordingId: string,
  synthesis: SynthesisResult,
): Promise<WikiUpdateResult> {
  const bits = [
    synthesis.summary.slice(0, 160),
    ...synthesis.bulletPoints.slice(0, 3),
    ...synthesis.wikiUpdatePlan.slice(0, 2),
  ]
    .filter(Boolean)
    .join(' · ');
  await appendConversationLogLine(`Legacy synthesis — recording \`${recordingId}\` — ${bits}`);
  return { applied: true, message: 'Appended summary line to local wiki log.' };
}
