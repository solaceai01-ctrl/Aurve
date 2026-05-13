import { create } from 'zustand';
import type {
  LlmStructuredSynthesis,
  ProcessingStatus,
  Recording,
  TranscriptSegment,
  TranscriptionPipelineStage,
} from '../types';
import { deleteFileUri } from '../services/audioService';
import {
  registerRecordingAudioUri,
  transcribeAudioFile,
  unregisterRecordingAudioUri,
  waitForTranscriptionSegments,
} from '../services/transcriptionService';
import { routeLlmSynthesisToConfirmations } from '../services/intentRouter';
import { synthesizeMeetingFromTranscript } from '../services/llmService';
import { useConfirmationQueueStore } from './useConfirmationQueueStore';
import { useAppStore } from './useAppStore';
import { useRecordingsStore } from './useRecordingsStore';

type MeetingUiStep =
  | 'idle'
  | 'recording'
  | 'paused'
  | 'stopped'
  | 'transcribing'
  | 'transcribed'
  | 'synthesizing'
  | 'synthesized';

interface MeetingState {
  uiStep: MeetingUiStep;
  elapsedSeconds: number;
  mockTranscript: TranscriptSegment[];
  llmSynthesis: LlmStructuredSynthesis | null;
  sessionId: string | null;
  savedMeetingUri: string | null;
  savedMeetingDurationSec: number;
  transcriptionStage: TranscriptionPipelineStage | 'idle' | 'queued' | 'failed' | 'completed';
  transcriptionError: string | null;
  /** Shown when synthesis throws (e.g. unexpected API response). */
  synthesisError: string | null;
  beginMeetingSession: () => string;
  pause: () => void;
  resume: () => void;
  completeMeetingStop: (savedUri: string, durationSec: number) => void;
  transcribe: () => Promise<void>;
  synthesize: () => Promise<void>;
  reset: () => Promise<void>;
  /** Web-only: load sample transcript so Synthesize can call the backend without native recording. */
  seedWebDemoMeeting: () => void;
  /** Web-only: load transcript segments from JSON (file upload or paste flow). */
  loadWebTranscriptFromSegments: (segments: TranscriptSegment[]) => void;
}

export const useMeetingStore = create<MeetingState>((set, get) => ({
  uiStep: 'idle',
  elapsedSeconds: 0,
  mockTranscript: [],
  llmSynthesis: null,
  sessionId: null,
  savedMeetingUri: null,
  savedMeetingDurationSec: 0,
  transcriptionStage: 'idle',
  transcriptionError: null,
  synthesisError: null,
  beginMeetingSession: () => {
    const sessionId = `sess_${Date.now()}`;
    set({
      uiStep: 'recording',
      elapsedSeconds: 0,
      mockTranscript: [],
      llmSynthesis: null,
      sessionId,
      savedMeetingUri: null,
      savedMeetingDurationSec: 0,
      transcriptionStage: 'idle',
      transcriptionError: null,
      synthesisError: null,
    });
    return sessionId;
  },
  pause: () => {
    if (get().uiStep === 'recording') set({ uiStep: 'paused' });
  },
  resume: () => {
    if (get().uiStep === 'paused') set({ uiStep: 'recording' });
  },
  completeMeetingStop: (savedUri, durationSec) => {
    if (get().uiStep !== 'recording' && get().uiStep !== 'paused') return;
    const sid = get().sessionId;
    if (sid && savedUri) {
      registerRecordingAudioUri(sid, savedUri);
    }
    set({
      uiStep: 'stopped',
      savedMeetingUri: savedUri,
      savedMeetingDurationSec: durationSec,
    });
  },
  transcribe: async () => {
    if (get().uiStep !== 'stopped') return;
    const uri = get().savedMeetingUri;
    if (!uri) {
      set({ transcriptionError: 'No saved audio to transcribe.', transcriptionStage: 'failed' });
      return;
    }
    set({
      uiStep: 'transcribing',
      transcriptionStage: 'queued',
      transcriptionError: null,
    });
    try {
      const { jobId } = await transcribeAudioFile(uri);
      const segments = await waitForTranscriptionSegments(jobId, (status) => {
        if (status.stage === 'failed' || status.stage === 'completed') return;
        set({ transcriptionStage: status.stage as TranscriptionPipelineStage });
      });
      set({
        uiStep: 'transcribed',
        mockTranscript: segments,
        // Keep the pipeline visible with all four checkmarks; cleared on reset/restart.
        transcriptionStage: 'completed',
        transcriptionError: null,
        synthesisError: null,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Transcription failed.';
      set({
        uiStep: 'stopped',
        transcriptionStage: 'failed',
        transcriptionError: msg,
      });
    }
  },
  synthesize: async () => {
    if (get().uiStep !== 'transcribed') return;
    const segments = get().mockTranscript;
    const sessionId = get().sessionId;
    if (!sessionId) return;
    set({ uiStep: 'synthesizing', synthesisError: null });
    try {
      const payload = await synthesizeMeetingFromTranscript({
        recordingId: sessionId,
        segments,
        meetingAnchorIso: new Date().toISOString(),
      });
      const pending = routeLlmSynthesisToConfirmations(sessionId, payload);
      useConfirmationQueueStore.getState().enqueueMany(pending);
      const durationSec = get().savedMeetingDurationSec;
      const audioUri = get().savedMeetingUri || undefined;
      set({
        uiStep: 'synthesized',
        llmSynthesis: payload,
        synthesisError: null,
      });
      const now = new Date();
      const dateKey = now.toISOString().slice(0, 10);
      const privateOn = useAppStore.getState().settings.privateMode;
      const rawTitle = segments[0]?.text?.trim() || 'Meeting';
      const title = rawTitle.length > 56 ? `${rawTitle.slice(0, 54)}…` : rawTitle;
      const rec: Recording = {
        id: sessionId,
        title,
        type: 'meeting',
        dateKey,
        dateLabel: 'Today',
        startTime: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        durationSeconds: durationSec,
        audioUri,
        peopleIds: [],
        tags: ['#meeting'],
        summary: payload.summary,
        transcript: segments,
        notes: payload.bulletPoints.join('\n'),
        isPrivate: privateOn,
        processingStatus: 'synthesized',
      };
      useRecordingsStore.getState().upsertRecording(rec);
    } catch (e) {
      set({
        uiStep: 'transcribed',
        synthesisError: e instanceof Error ? e.message : 'Synthesis failed.',
      });
    }
  },
  reset: async () => {
    const uri = get().savedMeetingUri;
    const sid = get().sessionId;
    if (sid) {
      useConfirmationQueueStore.getState().clearMeetingSession(sid);
    }
    await deleteFileUri(uri);
    if (sid) {
      unregisterRecordingAudioUri(sid);
    }
    set({
      uiStep: 'idle',
      elapsedSeconds: 0,
      mockTranscript: [],
      llmSynthesis: null,
      sessionId: null,
      savedMeetingUri: null,
      savedMeetingDurationSec: 0,
      transcriptionStage: 'idle',
      transcriptionError: null,
      synthesisError: null,
    });
  },
  seedWebDemoMeeting: () => {
    const sessionId = `webdemo_${Date.now()}`;
    set({
      uiStep: 'transcribed',
      elapsedSeconds: 0,
      sessionId,
      savedMeetingUri: '',
      savedMeetingDurationSec: 90,
      transcriptionStage: 'idle',
      transcriptionError: null,
      synthesisError: null,
      llmSynthesis: null,
      mockTranscript: [
        {
          id: 'web_seg1',
          startTime: '00:00',
          endTime: '00:12',
          speakerId: 'spk_you',
          speakerLabel: 'You',
          text: 'Web demo: quick status on the roadmap and blockers.',
          confidence: 0.9,
        },
        {
          id: 'web_seg2',
          startTime: '00:12',
          endTime: '00:28',
          speakerId: 'spk_a',
          speakerLabel: 'Speaker A',
          text: 'We should align owners and ship a beta next month.',
          confidence: 0.85,
        },
      ],
    });
  },
  loadWebTranscriptFromSegments: (segments) => {
    const sessionId = `webupload_${Date.now()}`;
    set({
      uiStep: 'transcribed',
      elapsedSeconds: 0,
      sessionId,
      savedMeetingUri: '',
      savedMeetingDurationSec: Math.max(60, segments.length * 45),
      transcriptionStage: 'idle',
      transcriptionError: null,
      synthesisError: null,
      llmSynthesis: null,
      mockTranscript: segments,
    });
  },
}));

export function useHistoryRecordings(): Recording[] {
  const hidePrivate = useAppStore((s) => s.settings.hidePrivateFromHistory);
  const recordings = useRecordingsStore((s) => s.recordings);
  return hidePrivate ? recordings.filter((r) => !r.isPrivate) : recordings;
}

export function statusForMeetingStep(step: MeetingUiStep): ProcessingStatus {
  switch (step) {
    case 'recording':
      return 'recording';
    case 'paused':
      return 'paused';
    case 'stopped':
      return 'audio_saved';
    case 'transcribing':
      return 'transcribing';
    case 'transcribed':
      return 'transcribed';
    case 'synthesizing':
      return 'synthesizing';
    case 'synthesized':
      return 'synthesized';
    default:
      return 'new';
  }
}
