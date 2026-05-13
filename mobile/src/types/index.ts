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

/** Sub-states while a transcription job runs (Phase 3 UI + mock backend). */
export type TranscriptionPipelineStage =
  | 'queued'
  | 'audio_saved'
  | 'voice_filtered'
  | 'speakers_separated'
  | 'transcript_ready';

export interface TranscriptionJobStatus {
  jobId: string;
  stage: TranscriptionPipelineStage | 'failed' | 'completed';
  segments?: TranscriptSegment[];
  errorMessage?: string;
}

export interface Recording {
  id: string;
  /** Future: ties this row to a cloud account when sync exists. */
  ownerUserId?: string;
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
  /** True after user chose “delete transcript, keep summary”. */
  transcriptRemoved?: boolean;
  notes?: string;
  isPrivate?: boolean;
  /** User marked this memory as incorrect (Phase 7). */
  memoryMarkedWrongAt?: string;
  processingStatus: ProcessingStatus;
}

export interface Person {
  id: string;
  /** Future: account scope for sync. */
  ownerUserId?: string;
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
  ownerUserId?: string;
  title: string;
  dueDate?: string;
  priority?: 'low' | 'medium' | 'high';
  sourceRecordingId: string;
  sourceSegmentId?: string;
  status: 'pending_confirmation' | 'active' | 'done' | 'ignored';
}

export interface UserProfile {
  name?: string;
  /** Set from authenticated account (mock or future OAuth). */
  email?: string;
  age?: string;
  dateOfBirth?: string;
  role?: string;
  preferredLanguage?: string;
}

/** Logged-in user (mock auth until a real backend is wired). */
export type AuthProviderKind = 'email' | 'google';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  /** Single letter or short initial for avatar placeholders. */
  avatarInitial: string;
  authProvider: AuthProviderKind;
}

export interface AppSettings {
  wakeVoiceEnabled: boolean;
  assistantName: string;
  speakWhenLocked: boolean;
  silentWhenAppOpen: boolean;
  requireConfirmationForActions: boolean;
  privateMode: boolean;
  /** When true, History hides recordings marked private. */
  hidePrivateFromHistory: boolean;
  retentionDays?: number;
  speechLanguage: string;
  llmMode: 'online' | 'offline';
}

export interface SynthesisResult {
  summary: string;
  bulletPoints: string[];
  meetingNotes: string;
  tasks: ExtractedTask[];
  peopleUpdates: string;
  wikiUpdatePlan: string[];
}

/** Pointer back to transcript for LLM outputs (Phase 4 structured JSON). */
export interface TranscriptSourceRef {
  segmentId: string;
  startTime?: string;
  endTime?: string;
  speakerLabel?: string;
}

export interface LlmActionItem {
  id: string;
  title: string;
  dueHint?: string;
  priority?: 'low' | 'medium' | 'high';
  sourceRefs: TranscriptSourceRef[];
}

export interface LlmCalendarCandidate {
  id: string;
  title: string;
  startTimeLabel?: string;
  endTimeLabel?: string;
  /** RFC3339 (ISO-8601) when the model resolves a concrete window — used for Google Calendar create after confirm. */
  startDateTime?: string;
  endDateTime?: string;
  notes?: string;
  sourceRefs: TranscriptSourceRef[];
}

export interface LlmPersonMention {
  name: string;
  roleHint?: string;
  sourceRefs: TranscriptSourceRef[];
}

export interface LlmUnidentifiedSpeaker {
  label: string;
  reason?: string;
  sourceRefs: TranscriptSourceRef[];
}

export interface LlmWikiUpdateProposal {
  id: string;
  title: string;
  body: string;
  sourceRefs: TranscriptSourceRef[];
}

/**
 * Structured LLM meeting synthesis (JSON-shaped). Mocked in-app until a backend is wired.
 */
export interface LlmStructuredSynthesis {
  summary: string;
  bulletPoints: string[];
  decisions: string[];
  actionItems: LlmActionItem[];
  calendarEvents: LlmCalendarCandidate[];
  peopleMentioned: LlmPersonMention[];
  unidentifiedSpeakers: LlmUnidentifiedSpeaker[];
  projectTags: string[];
  suggestedWikiUpdates: LlmWikiUpdateProposal[];
}

export interface WikiUpdateResult {
  applied: boolean;
  message: string;
}

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  timeLabel: string;
  /** Optional footnote for source-backed assistant replies (Phase 7). */
  sourceCitation?: string;
}

export interface WikiMemoryProposalPayload {
  proposalId: string;
  title: string;
  body: string;
  sourceRefs: TranscriptSourceRef[];
  recordingSessionId?: string;
}

/** Payload applied locally when user confirms a meeting-derived task or calendar suggestion (no Google yet). */
export type LocalConfirmationApplyPayload =
  | { kind: 'task'; title: string; dueHint?: string; priority?: 'low' | 'medium' | 'high' }
  | {
      kind: 'calendar';
      title: string;
      startTimeLabel?: string;
      endTimeLabel?: string;
      startDateTime?: string;
      endDateTime?: string;
    };

export interface PendingConfirmation {
  id: string;
  title: string;
  detail: string;
  kind: 'calendar' | 'task' | 'doc' | 'memory';
  /** Present for `memory` items routed from LLM synthesis — applied on user confirm (Phase 5). */
  memoryWikiProposal?: WikiMemoryProposalPayload;
  /** When set, Confirm adds a local Tasks / Reminders row (Google sync is optional later). */
  localApply?: LocalConfirmationApplyPayload;
}

export interface ReminderMock {
  id: string;
  title: string;
  timeLabel: string;
  enabled: boolean;
}

export interface TaskMock {
  id: string;
  title: string;
  dueLabel: string;
  done: boolean;
  source: string;
}

export interface ProjectMock {
  id: string;
  name: string;
  lastActivity: string;
  recordingCount: number;
}

/** Phase 1 naming parity with AURVA_CURSOR_PHASE_PROMPTS (approval checklist). */
export type Conversation = Recording;

/** Task row in the Tasks screen mock (`TaskMock`). */
export type Task = TaskMock;

export type Reminder = ReminderMock;
export type Project = ProjectMock;

/**
 * Proposed LLM Wiki / memory change before user confirmation (Phase 1 placeholder shape).
 * Distinct from {@link WikiUpdateResult} (apply outcome).
 */
export interface WikiUpdate {
  id: string;
  title: string;
  body: string;
  recordingId?: string;
  status?: 'pending_review' | 'applied' | 'dismissed';
}
