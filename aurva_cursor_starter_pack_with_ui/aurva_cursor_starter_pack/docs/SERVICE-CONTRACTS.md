# Service Contracts for Later Phases

```ts
export async function startMeetingRecording(): Promise<{ recordingId: string }>;
export async function pauseMeetingRecording(recordingId: string): Promise<void>;
export async function resumeMeetingRecording(recordingId: string): Promise<void>;
export async function stopMeetingRecording(recordingId: string): Promise<{ audioUri: string; durationSeconds: number }>;

export async function transcribeRecording(recordingId: string, audioUri: string): Promise<TranscriptSegment[]>;
export async function synthesizeTranscript(recordingId: string, transcript: TranscriptSegment[]): Promise<SynthesisResult>;

export async function updateWikiFromSynthesis(recordingId: string, synthesis: SynthesisResult): Promise<WikiUpdateResult>;

export async function createCalendarEventFromSuggestion(suggestionId: string): Promise<void>;
export async function createTaskFromSuggestion(taskId: string): Promise<void>;

export async function identifyUnknownVoice(input: {
  unidentifiedVoiceId: string;
  name: string;
  relationship?: string;
  context?: string;
}): Promise<Person>;
```
