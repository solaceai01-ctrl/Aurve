# Aurva Data Model

Use these interfaces as the starting point.

```ts
export type RecordingType = 'meeting' | 'conversation' | 'note';

export type ProcessingStatus =
  | 'new'
  | 'recording'
  | 'paused'
  | 'stopped'
  | 'audio_saved'
  | 'transcribing'
  | 'transcribed'
  | 'synthesizing'
  | 'synthesized'
  | 'saved_to_memory'
  | 'error';

export interface TranscriptSegment {
  id: string;
  startTime: string;
  endTime?: string;
  speakerId: string;
  speakerLabel: string;
  text: string;
  confidence?: number;
}

export interface Recording {
  id: string;
  title: string;
  type: RecordingType;
  dateKey: string;
  dateLabel: string;
  startTime: string;
  endTime?: string;
  durationSeconds: number;
  audioUri?: string;
  peopleIds: string[];
  tags: string[];
  summary?: string;
  transcript?: TranscriptSegment[];
  isPrivate?: boolean;
  processingStatus: ProcessingStatus;
}

export interface Person {
  id: string;
  name: string;
  role?: string;
  relationship?: string;
  context?: string;
  topics: string[];
  lastSeen?: string;
  voiceSampleIds?: string[];
  conversationIds: string[];
  nextAction?: string;
}

export interface UnidentifiedVoice {
  id: string;
  label: string;
  recordingId: string;
  sampleAudioUri?: string;
  sampleStartTime?: string;
  sampleEndTime?: string;
  suggestedContext?: string;
  status: 'unreviewed' | 'linked' | 'ignored';
}

export interface ExtractedTask {
  id: string;
  title: string;
  dueDate?: string;
  priority?: 'low' | 'medium' | 'high';
  sourceRecordingId: string;
  sourceSegmentId?: string;
  status: 'pending_confirmation' | 'active' | 'done' | 'ignored';
}

export interface UserProfile {
  name?: string;
  age?: string;
  dateOfBirth?: string;
  role?: string;
  preferredLanguage?: string;
}

export interface AppSettings {
  wakeVoiceEnabled: boolean;
  assistantName: string;
  speakWhenLocked: boolean;
  silentWhenAppOpen: boolean;
  requireConfirmationForActions: boolean;
  privateMode: boolean;
  retentionDays?: number;
  speechLanguage: string;
  llmMode: 'online' | 'offline';
}
```
