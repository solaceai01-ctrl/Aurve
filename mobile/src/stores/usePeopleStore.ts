import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { seedPeople, seedUnknownVoices } from '../mocks/seedData';
import type { Person, UnidentifiedVoice } from '../types';
import { useRecordingsStore } from './useRecordingsStore';

interface PeopleState {
  people: Person[];
  unknownVoices: UnidentifiedVoice[];
  linkVoice: (voiceId: string, name: string, relationship?: string, context?: string) => void;
  mergePeople: (keepId: string, removeId: string) => void;
}

export const usePeopleStore = create<PeopleState>()(
  persist(
    (set, get) => ({
      people: seedPeople,
      unknownVoices: seedUnknownVoices,
      linkVoice: (voiceId, name, relationship, context) => {
        const voice = get().unknownVoices.find((v) => v.id === voiceId);
        if (!voice) return;
        const person: Person = {
          id: `p_${Date.now()}`,
          name,
          relationship,
          context,
          topics: [],
          conversationIds: [voice.recordingId],
          voiceSampleIds: [voiceId],
        };
        set({
          people: [...get().people, person],
          unknownVoices: get().unknownVoices.map((v) =>
            v.id === voiceId ? { ...v, status: 'linked' as const } : v,
          ),
        });
      },
      mergePeople: (keepId, removeId) => {
        if (keepId === removeId) return;
        const { people } = get();
        const keep = people.find((p) => p.id === keepId);
        const remove = people.find((p) => p.id === removeId);
        if (!keep || !remove) return;
        const merged: Person = {
          ...keep,
          conversationIds: [...new Set([...keep.conversationIds, ...remove.conversationIds])],
          topics: [...new Set([...keep.topics, ...remove.topics])],
          nextAction: keep.nextAction ?? remove.nextAction,
          relationship: keep.relationship ?? remove.relationship,
          context: keep.context ?? remove.context,
        };
        set({
          people: people.filter((p) => p.id !== removeId && p.id !== keepId).concat(merged),
        });
      },
    }),
    {
      name: 'aurva-people-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ people: s.people, unknownVoices: s.unknownVoices }),
    },
  ),
);

/** Resolve a recording by id from the live recordings store (Phase 7). */
export function recordingById(id: string) {
  return useRecordingsStore.getState().getById(id);
}
