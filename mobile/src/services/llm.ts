import type { ExtractedTask, SynthesisResult, TranscriptSegment } from '../types';
import { assistantChatReply, synthesizeMeetingFromTranscript } from './llmService';

/**
 * Legacy adapter — prefer {@link synthesizeMeetingFromTranscript} for structured JSON.
 */
export async function synthesizeTranscript(
  recordingId: string,
  transcript: TranscriptSegment[],
): Promise<SynthesisResult> {
  const structured = await synthesizeMeetingFromTranscript({
    recordingId,
    segments: transcript,
  });
  return {
    summary: structured.summary,
    bulletPoints: structured.bulletPoints,
    meetingNotes: [structured.decisions.join('\n'), structured.projectTags.join(', ')]
      .filter(Boolean)
      .join('\n\n'),
    tasks: structured.actionItems.map(
      (t): ExtractedTask => ({
        id: t.id,
        title: t.title,
        dueDate: t.dueHint,
        priority: t.priority,
        sourceRecordingId: recordingId,
        sourceSegmentId: t.sourceRefs[0]?.segmentId,
        status: 'pending_confirmation',
      }),
    ),
    peopleUpdates: structured.peopleMentioned.map((p) => p.name).join(', '),
    wikiUpdatePlan: structured.suggestedWikiUpdates.map((w) => w.title),
  };
}

export async function mockAssistantReply(userText: string): Promise<string> {
  return assistantChatReply(userText);
}

export async function mockSpeechToText(_durationMs: number): Promise<string> {
  // TODO: replace with on-device or cloud STT
  void _durationMs;
  return 'Mock transcribed text from voice input. Edit before sending.';
}
