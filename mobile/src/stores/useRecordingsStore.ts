import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Recording, TranscriptSegment } from '../types';
import { seedRecordings } from '../mocks/seedData';

function cloneRecordings(): Recording[] {
  return JSON.parse(JSON.stringify(seedRecordings)) as Recording[];
}

interface RecordingsState {
  recordings: Recording[];
  getById: (id: string) => Recording | undefined;
  upsertRecording: (r: Recording) => void;
  patchRecording: (id: string, patch: Partial<Recording>) => void;
  removeRecording: (id: string) => void;
  renameSpeakerLabel: (recordingId: string, speakerId: string, newLabel: string) => void;
}

export const useRecordingsStore = create<RecordingsState>()(
  persist(
    (set, get) => ({
      recordings: cloneRecordings(),
      getById: (id) => get().recordings.find((r) => r.id === id),
      upsertRecording: (r) =>
        set((s) => {
          const i = s.recordings.findIndex((x) => x.id === r.id);
          if (i >= 0) {
            const next = [...s.recordings];
            next[i] = { ...next[i], ...r };
            return { recordings: next };
          }
          return { recordings: [r, ...s.recordings] };
        }),
      patchRecording: (id, patch) =>
        set((s) => ({
          recordings: s.recordings.map((x) => (x.id === id ? { ...x, ...patch } : x)),
        })),
      removeRecording: (id) =>
        set((s) => ({
          recordings: s.recordings.filter((x) => x.id !== id),
        })),
      renameSpeakerLabel: (recordingId, speakerId, newLabel) =>
        set((s) => ({
          recordings: s.recordings.map((rec) => {
            if (rec.id !== recordingId || !rec.transcript?.length) return rec;
            const transcript: TranscriptSegment[] = rec.transcript.map((seg) =>
              seg.speakerId === speakerId ? { ...seg, speakerLabel: newLabel.trim() || seg.speakerLabel } : seg,
            );
            return { ...rec, transcript };
          }),
        })),
    }),
    {
      name: 'aurva-recordings-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ recordings: s.recordings }),
    },
  ),
);
